<?php

declare(strict_types=1);

namespace App\Account\Presentation\Http;

use App\Account\Application\ExternalIdentity;
use App\Account\Application\GoogleAccounts;
use App\Account\Application\SignIn;
use App\Account\Application\SignInFailed;
use App\Account\Domain\User;
use App\Shared\Application\Refusal;
use Psr\Clock\ClockInterface;
use Psr\Log\LoggerInterface;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Twig\Environment;

/**
 * The sign-in session keeps the state and PKCE verifier for the trip to Google and back (§23.2).
 * For a new player it then keeps the verified identity until they confirm registration (§23.1).
 */
final readonly class GoogleController
{
    private const string SESSION_KEY = 'google_sign_in';
    private const string REGISTRATION_KEY = 'google_registration';
    // Only screens of the game (§24) start signing in, so only they are a way back: never another site.
    private const string RETURN_PATTERN = '#^/game(?:/[a-z0-9-]+)*$#D';
    // §24.1: the cossack, the first screen of the game, where signing out leads as well.
    private const string DEFAULT_RETURN = '/game';

    public function __construct(
        private GoogleAccounts $google,
        private SignIn $signIn,
        private DeviceCookie $cookie,
        private UrlGeneratorInterface $urls,
        private RateLimiterFactoryInterface $signInLimiter,
        private LoggerInterface $logger,
        private ClockInterface $clock,
    ) {
    }

    #[Route('/connect/google', name: 'connect_google', methods: ['GET'])]
    public function start(Request $request): RedirectResponse
    {
        $returnTo = self::returnPath($request->query->all()['to'] ?? null);

        if (!$this->google->isConfigured()
            || !$this->signInLimiter->create($request->getClientIp() ?? 'unknown')->consume()->isAccepted()
        ) {
            return self::back($returnTo, 'failed');
        }

        $state = self::randomToken();
        $verifier = self::randomToken();
        $request->getSession()->remove(self::REGISTRATION_KEY);
        $request->getSession()->set(self::SESSION_KEY, ['state' => $state, 'verifier' => $verifier, 'to' => $returnTo]);

        return new RedirectResponse($this->google->authorizationUrl($this->callbackUrl(), $state, $verifier));
    }

    #[Route('/connect/google/check', name: 'connect_google_check', methods: ['GET'])]
    public function check(Request $request): RedirectResponse
    {
        // One answer per sign-in: a repeated or forged answer finds nothing to finish.
        $pending = $request->getSession()->remove(self::SESSION_KEY);

        if (!\is_array($pending) || !\is_string($pending['state'] ?? null) || !\is_string($pending['verifier'] ?? null)) {
            return self::back(self::DEFAULT_RETURN, 'failed');
        }

        $returnTo = self::returnPath($pending['to'] ?? null);
        $query = $request->query->all();
        $state = $query['state'] ?? null;
        $code = $query['code'] ?? null;

        // The state proves that this browser started the sign-in, not a page of someone else.
        if (!\is_string($state) || !hash_equals($pending['state'], $state)) {
            return self::back($returnTo, 'failed');
        }

        if ('access_denied' === ($query['error'] ?? null)) {
            return self::back($returnTo, 'cancelled');
        }

        if (!\is_string($code) || '' === $code) {
            return self::back($returnTo, 'failed');
        }

        try {
            $identity = $this->google->identify($this->callbackUrl(), $code, $pending['verifier']);
        } catch (SignInFailed $exception) {
            $this->logger->notice('Signing in with Google failed.', ['exception' => $exception]);

            return self::back($returnTo, 'failed');
        }

        return $this->finish($request, $identity, $returnTo);
    }

    #[Route('/connect/google/register', name: 'connect_google_register', methods: ['GET', 'POST'])]
    public function register(Request $request, Environment $twig): Response
    {
        $session = $request->getSession();
        $registration = $session->get(self::REGISTRATION_KEY);
        if (!$registration instanceof PendingRegistration) {
            return self::back(self::DEFAULT_RETURN, 'failed');
        }

        $returnTo = $registration->returnTo;
        if ($registration->expiresAt <= $this->clock->now()) {
            $session->remove(self::REGISTRATION_KEY);

            return self::back($returnTo, 'failed');
        }

        if ($request->isMethod('POST')) {
            $fields = $request->request->all();
            if (!\is_string($fields['token'] ?? null) || !hash_equals($registration->token, $fields['token'])) {
                return self::back($returnTo, 'failed');
            }
            if (isset($fields['cancel'])) {
                $session->remove(self::REGISTRATION_KEY);

                return self::back($returnTo, 'cancelled');
            }
            if (User::TERMS_VERSION === ($fields['terms'] ?? null)) {
                $session->remove(self::REGISTRATION_KEY);

                return $this->finish($request, $registration->identity, $returnTo, acceptedTerms: true);
            }
        }

        $html = $twig->render('account/register.html.twig', [
            'account' => $registration->identity->email ?? $registration->identity->name,
            'token' => $registration->token,
            'version' => User::TERMS_VERSION,
            'missingTerms' => $request->isMethod('POST'),
        ]);

        return new Response($html, $request->isMethod('POST') ? Response::HTTP_UNPROCESSABLE_ENTITY : Response::HTTP_OK, [
            'Cache-Control' => 'private, no-store',
        ]);
    }

    private function finish(Request $request, ExternalIdentity $identity, string $returnTo, bool $acceptedTerms = false): RedirectResponse
    {
        try {
            $token = ($this->signIn)($identity, $this->cookie->read($request), $acceptedTerms);
        } catch (Refusal $exception) {
            $this->logger->notice('Opening the account failed.', ['exception' => $exception]);

            return self::back($returnTo, 'failed');
        }

        if (null === $token) {
            $request->getSession()->set(self::REGISTRATION_KEY, new PendingRegistration(
                $identity,
                $returnTo,
                self::randomToken(),
                $this->clock->now()->modify('+15 minutes'),
            ));

            return new RedirectResponse($this->urls->generate('connect_google_register'));
        }

        $response = self::back($returnTo, 'done');
        $this->cookie->issue($response, $token);

        return $response;
    }

    // Google sends the browser back only to an address registered for the client (section 11 of the plan).
    private function callbackUrl(): string
    {
        return $this->urls->generate('connect_google_check', [], UrlGeneratorInterface::ABSOLUTE_URL);
    }

    private static function returnPath(mixed $path): string
    {
        return \is_string($path) && 1 === preg_match(self::RETURN_PATTERN, $path) ? $path : self::DEFAULT_RETURN;
    }

    private static function back(string $returnTo, string $outcome): RedirectResponse
    {
        return new RedirectResponse($returnTo.'?sign-in='.$outcome);
    }

    // 256 random bits, base64url: a valid PKCE verifier as well (RFC 7636).
    private static function randomToken(): string
    {
        return rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
    }
}
