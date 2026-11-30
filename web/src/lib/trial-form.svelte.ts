import { MOCK_NOW, devices, type Experiment, type Trial } from './mock.ts';
import { dateStart, isCurrent } from './trials.ts';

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
	startDate = $state('');
	startTime = $state('');

	reset(deviceId = '') {
		this.name = '';
		this.recipe = '';
		this.deviceId = deviceId;
		this.startDate = MOCK_NOW.toISOString().slice(0, 10);
		this.startTime = MOCK_NOW.toTimeString().slice(0, 5);
	}

	// The form's date and local time as a UTC timestamp
	startedAt(): string | undefined {
		const time = new Date(`${this.startDate}T${this.startTime}`);
		return Number.isNaN(time.getTime()) ? undefined : time.toISOString();
	}

	canCreate(trials: Trial[]): boolean {
		return (
			this.name.trim() !== '' &&
			this.recipe !== '' &&
			devices.some((device) => device.id === this.deviceId) &&
			!runningOn(trials, this.deviceId) &&
			!Number.isNaN(dateStart(this.startDate)) &&
			this.startedAt() !== undefined
		);
	}

	build(experiment: Pick<Experiment, 'id' | 'name'>, id: string): Trial {
		return {
			id,
			name: this.name.trim(),
			experimentId: experiment.id,
			experimentName: experiment.name,
			recipeName: this.recipe,
			deviceId: this.deviceId,
			deviceName: devices.find((device) => device.id === this.deviceId)!.name,
			startDate: this.startDate,
			startedAt: this.startedAt()!,
			status: 'active'
		};
	}
}
