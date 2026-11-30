// The parts of ECharts we use. Imported dynamically so it stays out of other pages.
import { init, use } from 'echarts/core';
import { LineChart } from 'echarts/charts';
import {
	DataZoomInsideComponent,
	GridComponent,
	MarkLineComponent,
	TooltipComponent
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

use([
	LineChart,
	GridComponent,
	TooltipComponent,
	MarkLineComponent,
	DataZoomInsideComponent,
	CanvasRenderer
]);

export { init };
