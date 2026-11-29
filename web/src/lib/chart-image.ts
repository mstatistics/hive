// Puts charts together into one PNG, with a title and a trial legend so they can be read
// away from the page

// Draws one chart, with its own axis titles
export type DrawChart = (
	width: number,
	height: number,
	pixelRatio: number
) => HTMLCanvasElement | undefined;

const WIDTH = 1200;
const MARGIN = 32;
const CHART_HEIGHT = 360;
const SCALE = 2;
const TEXT = '#000';

export async function chartImage(
	title: string,
	legend: { name: string; color: string }[],
	charts: DrawChart[],
	fontFamily: string
): Promise<Blob | null> {
	const inner = WIDTH - MARGIN * 2;
	const font = (size: number) => `${size}px ${fontFamily}`;
	const canvas = document.createElement('canvas');
	const context = canvas.getContext('2d')!;

	// Lay the legend out first, since the number of lines sets the height
	context.font = font(14);
	let x = 0;
	let line = 0;
	const entries = legend.map((entry) => {
		const size = 24 + context.measureText(entry.name).width + 24;
		if (x > 0 && x + size > inner) {
			x = 0;
			line++;
		}
		const placed = { ...entry, x, line };
		x += size;
		return placed;
	});

	const header = 64 + (line + 1) * 24;
	const panelHeight = CHART_HEIGHT + 20;
	const height = header + charts.length * panelHeight + MARGIN;
	canvas.width = WIDTH * SCALE;
	canvas.height = height * SCALE;
	context.scale(SCALE, SCALE);
	context.fillStyle = '#fff';
	context.fillRect(0, 0, WIDTH, height);
	context.textBaseline = 'middle';

	context.fillStyle = TEXT;
	context.font = font(22);
	context.fillText(title, MARGIN, MARGIN + 8, inner);

	context.font = font(14);
	for (const entry of entries) {
		const y = MARGIN + 44 + entry.line * 24;
		context.fillStyle = entry.color;
		context.fillRect(MARGIN + entry.x, y - 1.5, 18, 3);
		context.fillStyle = TEXT;
		context.fillText(entry.name, MARGIN + entry.x + 24, y);
	}

	for (const [index, draw] of charts.entries()) {
		const chart = draw(inner, CHART_HEIGHT, SCALE);
		if (!chart) return null;
		context.drawImage(chart, MARGIN, header + index * panelHeight + 20, inner, CHART_HEIGHT);
	}

	return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
