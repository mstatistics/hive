import { MOCK_NOW, devices, type Experiment, type Trial } from './mock.ts';
import { isCurrent } from './trials.ts';

// A device runs at most one unfinished trial, in this experiment or any other
export const runningOn = (trials: Trial[], deviceId: string) =>
	trials.find((trial) => trial.deviceId === deviceId && isCurrent(trial));

export function deviceOptions(trials: Trial[]) {
	return devices.map((device) => {
		const busy = runningOn(trials, device.id);
		let note = '';
		if (busy) note = ` – in use by ${busy.name}`;
		else if (device.status === 'offline') note = ' – offline';
		return { text: device.name + note, value: device.id, disabled: busy !== undefined };
	});
}

// The New trial form's fields and rules. The website and the touchscreen share them.
export class NewTrialForm {
	name = $state('');
	recipe = $state('');
	deviceId = $state('');

	reset(deviceId = '') {
		this.name = '';
		this.recipe = '';
		this.deviceId = deviceId;
	}

	canCreate(trials: Trial[]): boolean {
		return (
			this.name.trim() !== '' &&
			this.recipe !== '' &&
			devices.some((device) => device.id === this.deviceId) &&
			!runningOn(trials, this.deviceId)
		);
	}

	// A trial starts, and is planted, when it's created
	build(experiment: Pick<Experiment, 'id' | 'name'>, id: string): Trial {
		return {
			id,
			name: this.name.trim(),
			experimentId: experiment.id,
			experimentName: experiment.name,
			recipeName: this.recipe,
			deviceId: this.deviceId,
			deviceName: devices.find((device) => device.id === this.deviceId)!.name,
			startedAt: MOCK_NOW.toISOString(),
			status: 'active'
		};
	}
}
