import { Markdown } from '@effect/ui/html';
import type { DocumentEncoded } from '@effect/ui/html/Markdown';
import { blogPath } from './menu-data';
import type { Frontmatter } from './frontmatter';

type PostModule = {
	default: DocumentEncoded;
	frontmatter: typeof Frontmatter.Type | undefined;
};

export type Post = typeof Frontmatter.Type & {
	slug: string;
	body: Markdown.Document;
};

const files = import.meta.glob<PostModule>('../posts/*.md', { eager: true });

/** Every post in `posts/`, newest first. The file name is the slug. */
export const posts: ReadonlyArray<Post> = Object.entries(files)
	.map(([file, { default: body, frontmatter }]) => {
		if (!frontmatter) {
			throw new Error(`${file} needs a title and date at the top`);
		}
		return {
			...frontmatter,
			slug: file.replaceAll(/^.*\/|\.md$/g, ''),
			body: Markdown.decodeDocument(body)
		};
	})
	.sort((a, b) => b.date.localeCompare(a.date));

export const postPath = ({ slug }: Post) => `${blogPath}/${slug}`;

export const formatDate = (date: string) =>
	new Date(date).toLocaleDateString('en-US', {
		dateStyle: 'long',
		timeZone: 'UTC'
	});
