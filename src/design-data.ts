type Picture = {
	/** A file in `static/designs/`. */
	image: string;
	/** The image's size in pixels, which reserves its space while it loads. */
	width: number;
	height: number;
};

/** Drawn as it plays, by `src/butterfly.ts`. */
type Live = { live: 'butterfly' };

type Design = (Picture | Live) & {
	title: string;
	/** What it shows, for people who can't see it. */
	alt: string;
	/** Who made it, if you didn't. */
	by?: string;
	/** Where to see more of it. */
	url?: string;
	/** Work it builds on. */
	credits?: ReadonlyArray<{ label: string; url: string }>;
};

/** The designs at `/design`, in the order they are shown. */
export const designs: ReadonlyArray<Design> = [
	{
		title: 'Swallowtail',
		live: 'butterfly',
		alt: 'A swallowtail butterfly slowly beating its wings on a blue field. Rectangles swap it between white blocks, a blue specimen, a dotted outline with tracking marks, and coarse pixels.',
		credits: [
			{
				label: 'After Learner-1 by Supermemory',
				url: 'https://supermemory.ai/learner-1/'
			},
			{
				label: 'Photo by Didier Descouens, recoloured, CC BY-SA 4.0',
				url: 'https://commons.wikimedia.org/wiki/File:Papilio_machaon_MHNT_CUT_2013_3_11_Cahors_Female_Dorsal.jpg'
			}
		]
	},
	{
		title: 'How an agent learns',
		image: 'agent-memory.webp',
		width: 1912,
		height: 1088,
		alt: 'A diagram of an agent sending its activity to a small blue model, Learner-1, which updates a memory that returns with the next message. Flat beige and blue panels sit on a blurred peach and blue gradient, under a grid of tiny squares.'
	}
];
