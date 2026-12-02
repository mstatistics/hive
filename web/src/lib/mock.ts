import { sampleSetpoints } from './mock-setpoints.ts';
import type { RecipeSetpoints } from './recipe.ts';

export type TrialStatus = 'active' | 'completed' | 'paused';
export type DeviceStatus = 'online' | 'offline';

export interface Trial {
	id: string;
	name: string;
	experimentId: string;
	experimentName: string;
	recipeName: string;
	deviceId: string;
	deviceName: string;
	// When the trial was started, and so planted, as a UTC timestamp. Its date is day 0.
	startedAt: string;
	// Last day of the run (YYYY-MM-DD), set once completed
	endDate?: string;
	status: TrialStatus;
	thumbnail?: string;
	// Where the user last moved the trial to in its recipe: this phase, from this day
	anchor?: { phase: number; day: number };
	// Days added to a phase (or taken away), for this trial only, by phase
	extraDays?: Record<number, number>;
	// Recipes it ran on before its current one
	pastRecipes?: string[];
	// Changes made while it ran, with UTC timestamps
	history?: { at: string; label: string }[];
}

export interface Experiment {
	id: string;
	name: string;
	description: string;
	// Free text for display and search (a person, group or class). Linking it to a
	// user account is not planned.
	owner?: string;
	lastUpdated: string;
}

export interface Recipe {
	id: string;
	name: string;
	description: string;
	// Free text, the same as an experiment's owner
	owner?: string;
	// Days in each phase but the last, which lasts until the trial is ended
	phaseLengths: number[];
	// Each phase's setpoint curves, one entry per phase
	setpoints: RecipeSetpoints[];
}

export interface Device {
	id: string;
	name: string;
	model: string;
	status: DeviceStatus;
	lastSeen: string;
}

// The sample data is a snapshot taken at this moment
export const MOCK_NOW = new Date('2026-11-19T12:00:00Z');

export const currentOrg = {
	name: 'Hive Research Lab',
	initials: 'HR'
};

export const recipes: Recipe[] = [
	{
		id: 'r1',
		name: 'Mediterranean Herbs v2',
		description: 'Warmer days and a longer photoperiod for basil and oregano.',
		owner: 'Alex Rivera',
		phaseLengths: [14, 21],
		setpoints: sampleSetpoints.r1
	},
	{
		id: 'r2',
		name: 'Mediterranean Herbs v1',
		description: 'The first herb schedule, with a fixed light period.',
		owner: 'Alex Rivera',
		phaseLengths: [14, 21],
		setpoints: sampleSetpoints.r2
	},
	{
		id: 'r3',
		name: 'High-Yield Tomato',
		description: 'CO₂ enrichment during flowering and fruit set.',
		owner: 'Group 6',
		phaseLengths: [14, 21, 25],
		setpoints: sampleSetpoints.r3
	},
	{
		id: 'r4',
		name: 'Leafy Green Standard',
		description: 'Cool, steady conditions for lettuce and spinach.',
		owner: 'Period 4 Group 5',
		phaseLengths: [14],
		setpoints: sampleSetpoints.r4
	},
	{
		id: 'r5',
		name: 'Baby Greens Accelerated',
		description: 'Short cycle with high light intensity.',
		phaseLengths: [10],
		setpoints: sampleSetpoints.r5
	},
	{
		id: 'r6',
		name: 'Fast Track Microgreens',
		description: 'A dark germination stage, then blue-heavy light.',
		owner: 'Period 2 Group 1',
		phaseLengths: [4],
		setpoints: sampleSetpoints.r6
	},
	{
		id: 'r7',
		name: 'Deficit Irrigation v1',
		description: 'Reduced watering after establishment.',
		phaseLengths: [10, 15],
		setpoints: sampleSetpoints.r7
	}
];

const deviceNames: Record<string, string> = {
	d1: 'Chamber Alpha',
	d2: 'Chamber Beta',
	d3: 'Chamber Gamma',
	d4: 'Chamber Delta',
	d5: 'Chamber Epsilon',
	d6: 'Chamber Zeta'
};

function trial(
	id: string,
	name: string,
	experimentId: string,
	recipeName: string,
	deviceId: string,
	status: TrialStatus,
	date: string,
	endDate?: string
): Trial {
	return {
		id,
		name,
		experimentId,
		experimentName: experiments.find((exp) => exp.id === experimentId)!.name,
		recipeName,
		deviceId,
		deviceName: deviceNames[deviceId],
		// Sample start times, spread through the afternoon (UTC)
		startedAt: new Date(
			Date.parse(`${date}T14:00:00Z`) + ((Number(id.slice(1)) * 47) % 180) * 60_000
		).toISOString(),
		endDate,
		status,
		thumbnail: `https://picsum.photos/seed/${id}/520/340`
	};
}

export const experiments: Experiment[] = [
	{
		id: 'e1',
		name: 'Mediterranean Herbs',
		description: 'Optimising basil and oregano growth under variable LED spectra.',
		owner: 'Alex Rivera',
		lastUpdated: '2026-11-10'
	},
	{
		id: 'e2',
		name: 'High-Yield Tomato',
		description: 'Nutrient and CO₂ scheduling for maximum tomato fruit set.',
		owner: 'Group 6',
		lastUpdated: '2026-11-08'
	},
	{
		id: 'e3',
		name: 'Leafy Green Standard',
		description: 'Baseline growth recipe for fast-cycling leafy greens.',
		owner: 'Period 4 Group 5',
		lastUpdated: '2026-10-30'
	},
	{
		id: 'e4',
		name: 'Baby Greens Accelerated',
		description: 'High-intensity short-cycle protocol for baby leaf production.',
		lastUpdated: '2026-10-15'
	},
	{
		id: 'e5',
		name: 'Fast Track Microgreens',
		description: 'Ultra-short cycle with high blue-light ratio for density.',
		owner: 'Period 2 Group 1',
		lastUpdated: '2026-11-05'
	},
	{
		id: 'e6',
		name: 'Drought Stress Tolerance',
		description: 'Controlled deficit irrigation to improve secondary metabolite profiles.',
		lastUpdated: '2026-09-20'
	},
	{
		id: 'e7',
		name: 'Pepper Pilot',
		description: 'Planning a first run of compact peppers.',
		lastUpdated: '2026-09-02'
	}
];

// A device has at most one unfinished (active or paused) trial
const mh2 = 'Mediterranean Herbs v2';
const mh1 = 'Mediterranean Herbs v1';

export const trials: Trial[] = [
	trial('t1', 'Basil Batch 7', 'e1', mh2, 'd1', 'active', '2026-10-08'),
	trial('t2', 'Tomato Trial 3', 'e2', 'High-Yield Tomato', 'd2', 'active', '2026-09-22'),
	trial('t3', 'Spinach Cycle 2', 'e3', 'Leafy Green Standard', 'd3', 'paused', '2026-10-27'),
	trial('t4', 'Lettuce Mix A', 'e4', 'Baby Greens Accelerated', 'd4', 'completed', '2026-09-01', '2026-10-14'),
	trial('t5', 'Microgreens Run 5', 'e5', 'Fast Track Microgreens', 'd1', 'completed', '2026-09-20', '2026-10-04'),
	trial('t6', 'Drought Test A', 'e6', 'Deficit Irrigation v1', 'd2', 'completed', '2026-08-15', '2026-09-17'),
	trial('t7', 'Oregano Batch 2', 'e1', mh2, 'd4', 'active', '2026-11-05'),
	trial('t8', 'Cherry Tom. Trial 1', 'e2', 'High-Yield Tomato', 'd3', 'completed', '2026-10-01', '2026-10-21'),
	trial('t9', 'Basil Batch 6', 'e1', mh1, 'd4', 'completed', '2026-07-01', '2026-08-28'),
	trial('t10', 'Oregano Batch 1', 'e1', mh1, 'd1', 'completed', '2026-07-15', '2026-09-10'),
	trial('t11', 'Thyme Pilot', 'e1', mh1, 'd3', 'completed', '2026-08-01', '2026-09-25'),
	trial('t12', 'Rosemary Run 1', 'e1', mh1, 'd6', 'completed', '2026-08-01', '2026-09-30'),
	trial('t13', 'Sage Run 1', 'e1', mh2, 'd5', 'completed', '2026-08-05', '2026-10-02'),
	trial('t14', 'Marjoram Run 1', 'e1', mh2, 'd5', 'completed', '2026-10-05', '2026-11-10'),
	trial('t15', 'Mint Run 1', 'e1', mh2, 'd6', 'completed', '2026-10-05', '2026-11-12')
];

export const devices: Device[] = [
	{ id: 'd1', name: 'Chamber Alpha', model: 'GreenBox Pro 4000', status: 'online', lastSeen: '2026-11-19T11:59:00Z' },
	{ id: 'd2', name: 'Chamber Beta', model: 'GreenBox Pro 4000', status: 'online', lastSeen: '2026-11-19T11:58:45Z' },
	{ id: 'd3', name: 'Chamber Gamma', model: 'GreenBox Lite 2000', status: 'offline', lastSeen: '2026-11-18T18:00:00Z' },
	{ id: 'd4', name: 'Chamber Delta', model: 'GreenBox Pro 4000', status: 'online', lastSeen: '2026-11-19T11:55:00Z' },
	{ id: 'd5', name: 'Chamber Epsilon', model: 'GreenBox Pro 4000', status: 'online', lastSeen: '2026-11-19T11:59:10Z' },
	{ id: 'd6', name: 'Chamber Zeta', model: 'GreenBox Lite 2000', status: 'offline', lastSeen: '2026-11-17T09:00:00Z' }
];

// The sample device this UI is running on, for Home and device settings
export const thisDevice = devices[0];
