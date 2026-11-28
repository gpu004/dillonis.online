export async function startPostHog() {
	const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN?.trim();
	const host = import.meta.env.VITE_POSTHOG_HOST?.trim();

	if (!import.meta.env.PROD || !token || !host) {
		return;
	}

	try {
		const { default: posthog } =
			await import('posthog-js/dist/module.no-external');
		posthog.init(token, {
			api_host: host,
			capture_pageview: 'history_change',
			capture_pageleave: false,
			autocapture: false,
			disable_session_recording: true,
			disable_surveys: true,
			advanced_disable_flags: true,
			person_profiles: 'never',
			persistence: 'localStorage'
		});
	} catch {
		// Analytics should never prevent the page from working.
	}
}
