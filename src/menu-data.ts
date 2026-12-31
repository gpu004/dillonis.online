export const handle = 'gpu004';
export const homePath = '/';
export const linksPath = '/links';
export const projectsPath = '/projects';
export const storyPath = '/story';
export const blogPath = '/blog';
export const designPath = '/design';
/** Where Blog links go. Change it to `blogPath` once `posts/` has posts. */
export const blogHref: string = 'https://tushard.bearblog.dev/blog/';

/** Pages of this site open in the same tab. */
export const isInternal = (href: string) => href.startsWith('/');

export const menu = [
	{
		id: 'github',
		label: 'GitHub',
		keys: 'ggh',
		href: `https://github.com/${handle}`,
		color: 'group-hover:text-[#2dba4e] group-focus/link:text-[#2dba4e]'
	},
	{
		id: 'twitter',
		label: '𝕏 dot com, the everything app™',
		keys: 'gx',
		href: `https://x.com/${handle}`,
		color: 'group-hover:text-[#1D9BF0] group-focus/link:text-[#1D9BF0]'
	},
	{
		id: 'blog',
		label: 'Blog',
		keys: 'gb',
		href: blogHref,
		color: 'group-hover:text-[#f97316] group-focus/link:text-[#f97316]'
	},
	{
		id: 'youtube',
		label: 'YouTube',
		keys: 'gyt',
		href: 'https://www.youtube.com/@bobo5',
		color: 'group-hover:text-[#FF1A1A] group-focus/link:text-[#FF1A1A]'
	},
	{
		id: 'linkedin',
		label: 'LinkedIn',
		keys: 'gli',
		href: 'https://www.linkedin.com/in/dahiya-tushar/',
		color: 'group-hover:text-[#0a66c2] group-focus/link:text-[#0a66c2]'
	},
	{
		id: 'projects',
		label: 'Open Source Projects',
		keys: 'gop',
		href: projectsPath,
		color: 'group-hover:text-ctp-peach group-focus/link:text-ctp-peach'
	},
	{
		id: 'email',
		label: 'Contact Me',
		keys: 'gcm',
		href: 'mailto:tushardzig@gmail.com',
		color: 'group-hover:text-ctp-mauve group-focus/link:text-ctp-mauve'
	}
] as const;
