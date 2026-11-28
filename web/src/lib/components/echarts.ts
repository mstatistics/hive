// The parts of ECharts we use. Imported dynamically so it stays out of other pages.
import { connect, init, use } from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { DataZoomInsideComponent, GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

use([LineChart, GridComponent, TooltipComponent, DataZoomInsideComponent, CanvasRenderer]);

export { connect, init };
