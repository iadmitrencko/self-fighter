<?php

declare(strict_types=1);

namespace App\Content\Presentation\Http;

use App\Content\Domain\PageRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

// The pages about the service, written in Markdown.
final class PageController extends AbstractController
{
    public function __construct(private readonly PageRepository $pages)
    {
    }

    // What happens in the game (§24), so it is the page to read before the first fight.
    #[Route('/about', name: 'about', methods: ['GET'])]
    public function about(): Response
    {
        return $this->service('about');
    }

    // The terms a new player accepts at registration (§23.1).
    #[Route('/terms', name: 'terms', methods: ['GET'])]
    public function terms(): Response
    {
        return $this->service('terms');
    }

    private function service(string $slug): Response
    {
        return $this->render('content/service.html.twig', [
            'page' => $this->pages->find($slug) ?? throw $this->createNotFoundException(),
        ]);
    }
}
