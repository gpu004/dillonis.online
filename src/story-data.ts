/** Paragraphs shown before the map starts moving. */
export const storyIntro = [
	'I’m Tushar, and I write code. I started in 2017, when my high school offered C++ programming. I took it for two years.',
	'I’ve also moved a lot: eleven cities so far. This is how I got from Sonipat to New York.'
];

type Stop = {
	city: string;
	/** What the page says when it differs from the name on the map. */
	title?: string;
	region: string;
	/** Longitude, then latitude. */
	at: readonly [number, number];
	/** How many degrees the map shows while the plane is here. */
	span: number;
	/** How many places I lived in here, when it's more than one. */
	homes?: number;
	when?: string;
	story?: ReadonlyArray<string>;
};

/** Every place I have lived, in order. The plane flies this route. */
export const stops: ReadonlyArray<Stop> = [
	{
		city: 'Sonipat',
		region: 'Haryana',
		at: [77.02, 28.99],
		span: 3,
		story: ['Where the route starts.']
	},
	{ city: 'Gurgaon', region: 'Haryana', at: [77.03, 28.46], span: 2 },
	{ city: 'Gandhinagar', region: 'Gujarat', at: [72.64, 23.22], span: 7 },
	{
		city: 'Delhi',
		region: 'Six homes in one city',
		at: [77.2, 28.6],
		span: 1,
		homes: 6,
		story: [
			'I moved so often here that I just number them: Delhi 1 to Delhi 6.'
		]
	},
	{ city: 'Kota', region: 'Rajasthan', at: [75.86, 25.21], span: 6 },
	{ city: 'Hyderabad', region: 'Telangana', at: [78.49, 17.39], span: 10 },
	{
		city: 'Mysore',
		region: 'Karnataka',
		at: [76.64, 12.3],
		span: 8,
		when: '2020 – 2024',
		story: ['I moved here for my undergrad and graduated in June 2024.']
	},
	{ city: 'Bangalore', region: 'Karnataka', at: [77.59, 12.97], span: 5 },
	{
		city: 'Hyderabad',
		title: 'Hyderabad, again',
		region: 'Telangana',
		at: [78.49, 17.39],
		span: 10,
		when: '2024',
		story: [
			'I had always wanted to go to IIIT Hyderabad, one of the best computer science institutes in India. I didn’t get in for my undergrad. After graduating, I got in another way: a *research fellowship*.',
			'I wasn’t a student, but I got to live on campus and see what it was like. It was awesome. I loved the problems people there thought about, and how they approached them. It made me wonder what I had missed in the four years before. It was one of the best periods of my life.'
		]
	},
	{
		city: 'Rohtak',
		region: 'Haryana',
		at: [76.61, 28.9],
		span: 3,
		story: [
			'Afterwards I moved back home to my parents and worked remotely for *Zeta*, a startup based in New York. Five months in, another offer arrived.'
		]
	},
	{
		city: 'Abu Dhabi',
		region: 'United Arab Emirates',
		at: [54.38, 24.45],
		span: 10,
		when: '2025 – 2026',
		story: [
			'In April 2025, *QData* offered me a job as a quant developer. It meant moving to another country. I had always wanted to go out and see the world, so I went.',
			'It was my first international trip, and I stayed for a little more than a year.',
			'Meanwhile, one of my closest friends had moved to New York for grad school. We kept talking, and after a few of those conversations I had made up my mind.'
		]
	},
	{
		city: 'New York',
		region: 'United States',
		at: [-73.99, 40.73],
		span: 9,
		when: '2026 – now',
		story: [
			'I took the gamble and moved here for grad school at *NYU*. It was a great decision. New York is one of the most fun cities I’ve ever been in, mostly because of the people: everyone has a different accent and a different story.',
			'This one is mine so far.'
		]
	}
];

export const moves = stops.reduce((sum, { homes = 1 }) => sum + homes, 0) - 1;

export const career = [
	{
		place: 'NYU',
		role: 'Grad school. Programming languages and verification',
		when: '2026 – now'
	},
	{ place: 'QData', role: 'Quant developer, Abu Dhabi', when: '2025 – 2026' },
	{ place: 'Zeta', role: 'New York startup, remote', when: '5 months' },
	{ place: 'IIIT Hyderabad', role: 'Research fellow', when: '2024' },
	{ place: 'Undergrad', role: 'Mysore', when: '2020 – 2024' }
];
