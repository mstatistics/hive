import { error } from '@sveltejs/kit';
import { recipes } from '#lib/mock.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const recipe = recipes.find((item) => item.id === params.recipeId);
	if (!recipe) error(404, 'Recipe not found');
	return { recipe };
};
