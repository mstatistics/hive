import { trials } from './mock.ts';
import { experimentsInScope, trialsInScope } from './scope.ts';

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
export const formatActivity = (date: string) => dateFormat.format(new Date(date));

// The experiments in scope with their trial counts, newest activity first
export function experimentRows(kiosk: boolean) {
	return experimentsInScope(kiosk)
		.map((exp) => {
			// Counted from the trials themselves
			const own = trialsInScope(trials, kiosk).filter((trial) => trial.experimentId === exp.id);
			return {
				...exp,
				href: `/experiments/${exp.id}`,
				total: own.length,
				running: own.filter((trial) => trial.status === 'active').length,
				paused: own.filter((trial) => trial.status === 'paused').length
			};
		})
		.sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated));
}
