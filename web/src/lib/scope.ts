import { experiments, thisDevice, trials, type Experiment, type Trial } from './mock.ts';

// What each mode may show. Kiosk mode is for this device alone, and shouldn't hint that
// any other exists. Anything listing trials or experiments goes through here.

export function trialsInScope(all: Trial[], kiosk: boolean): Trial[] {
	return kiosk ? all.filter((trial) => trial.deviceId === thisDevice.id) : all;
}

// In kiosk mode: experiments with a trial on this device, and ones with no trials at all,
// such as a new one still waiting for its first
export function experimentInScope(experiment: Experiment, kiosk: boolean): boolean {
	if (!kiosk) return true;
	const own = trials.filter((trial) => trial.experimentId === experiment.id);
	return own.length === 0 || trialsInScope(own, kiosk).length > 0;
}

export const experimentsInScope = (kiosk: boolean) =>
	experiments.filter((experiment) => experimentInScope(experiment, kiosk));
