<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import Logo from '#lib/components/Logo.svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	const links = [
		{ href: '/dashboard', label: 'Today' },
		{ href: '/decks', label: 'Decks' },
		{ href: '/stats', label: 'Stats' },
		{ href: '/settings', label: 'Settings' }
	] as const;

	const isActive = (href: string) =>
		page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);
	const studying = $derived(page.url.pathname.startsWith('/study/'));
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<meta name="theme-color" content="#f6f4ef" />
	<meta
		name="description"
		content="RecallDeck — spaced-repetition flashcards that schedule your reviews for you."
	/>
</svelte:head>

<a
	href="#main"
	class="sr-only rounded-md bg-brand px-3 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
>
	Skip to content
</a>

{#if !studying}
	<header class="sticky top-0 z-30 border-b border-line/80 bg-paper/90 backdrop-blur">
		<div class="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
			<a
				href={resolve(data.user ? '/dashboard' : '/')}
				class="shrink-0 rounded-md"
				aria-label="RecallDeck home"
			>
				<Logo size={30} textClass={data.user ? 'hidden sm:inline' : ''} />
			</a>
			{#if data.user}
				<nav
					aria-label="Main"
					class="ml-auto flex min-w-0 items-center gap-1 overflow-x-auto sm:ml-6"
				>
					{#each links as link (link.href)}
						<a
							href={resolve(link.href)}
							class="rounded-lg px-2.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors sm:px-3 {isActive(
								link.href
							)
								? 'bg-brand-soft text-brand'
								: 'text-muted hover:text-ink'}"
							aria-current={isActive(link.href) ? 'page' : undefined}
						>
							{link.label}
						</a>
					{/each}
				</nav>
				<form method="POST" action="/logout" class="hidden sm:ml-auto sm:block">
					<button class="btn btn-ghost" type="submit">Sign out</button>
				</form>
			{:else}
				<div class="ml-auto flex items-center gap-2">
					<a href={resolve('/login')} class="btn btn-ghost">Sign in</a>
					<a href={resolve('/signup')} class="btn btn-primary">Get started</a>
				</div>
			{/if}
		</div>
	</header>
{/if}

<main
	id="main"
	class="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 sm:px-6 {studying ? 'max-w-3xl' : ''}"
>
	{@render children()}
</main>

{#if !studying}
	<footer class="mx-auto max-w-6xl px-4 pb-10 text-sm text-muted sm:px-6">
		<p>RecallDeck · spaced repetition with an SM-2 style scheduler · MIT licensed</p>
	</footer>
{/if}
