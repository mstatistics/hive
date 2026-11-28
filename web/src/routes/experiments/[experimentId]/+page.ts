import { error } from '@sveltejs/kit';
import { experiments } from '#lib/mock.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const experiment = experiments.find((exp) => exp.id === params.experimentId);
	if (!experiment) error(404, 'Experiment not found');
	return { experiment };
};
