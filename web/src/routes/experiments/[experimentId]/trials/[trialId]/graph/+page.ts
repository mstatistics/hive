import { error } from '@sveltejs/kit';
import { experiments, trials } from '#lib/mock.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const experiment = experiments.find((exp) => exp.id === params.experimentId);
	const trial = trials.find(
		(item) => item.id === params.trialId && item.experimentId === params.experimentId
	);
	if (!experiment || !trial) error(404, 'Trial not found');
	return { experiment, trial };
};
