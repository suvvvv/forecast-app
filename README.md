# UK Wind Generation Forecast Monitor

A full-stack challenge submission: (i) a **forecast monitoring app** that compares actual vs forecasted UK national wind generation, and (ii) **Jupyter notebooks** for forecast error analysis and wind reliability (recommended “reliable MW”).

## Repository structure

```
forecast-app/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── forecast-monitor/   # API route: fetches BMRS data, applies horizon logic
│   │   │       └── route.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx                 # Main UI: date range, horizon slider, chart
│   └── lib/
│       └── bmrs.ts                  # BMRS API client (WINDFOR, FUELHH)
├── notebooks/
│   ├── forecast_error_analysis.ipynb   # Error stats, by horizon, by time of day
│   ├── wind_reliability_analysis.ipynb # Historical actuals → P90 “reliable MW” recommendation
│   └── requirements.txt                # Python deps for notebooks
├── package.json
├── next.config.js
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.js
└── README.md
```

## How to run the application

### Prerequisites

- Node.js 18+
- npm (or yarn)

### Commands

```bash
# Install dependencies
npm install

# Development (with hot reload)
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

- **Production build and run**
  ```bash
  npm run build
  npm start
  ```

### Using the app

1. Set **Start time** and **End time** (date/time pickers). Data is only available from **January 2025** onwards.
2. Set **Forecast horizon** (0–48 hours): “latest forecast published at least this many hours before each target time.”
3. Click **Load data** to fetch from the BMRS API and plot:
   - **Blue line**: actual wind generation (FUELHH WIND, aggregated to hourly).
   - **Green line**: forecast (WINDFOR) for the chosen horizon. Missing forecasts are omitted.

The app is responsive and works on both web and mobile.

## Running the analysis notebooks

```bash
cd notebooks
pip install -r requirements.txt
jupyter notebook
```

Open:

- **forecast_error_analysis.ipynb** – Forecast error (mean, median, P99), variation with forecast horizon, and by time of day (UTC).
- **wind_reliability_analysis.ipynb** – Distribution of historical actual wind generation and a recommended “reliable MW” (P90) with reasoning.

Notebooks fetch data from the public BMRS API (`https://data.elexon.co.uk/bmrs/api/v1`); no API key is required.

## Deployed app

- **Vercel**: [Add your Vercel URL here after deployment]
- Or deploy to Heroku / another host using `npm run build` and `npm start` (or the platform’s Node.js buildpack).

## Data sources

- **Actual generation**: [BMRS FUELHH stream](https://bmrs.elexon.co.uk/api-documentation/endpoint/datasets/FUELHH/stream) – `fuelType` **WIND**; fields `startTime` (30-min), `generation`.
- **Forecast**: [BMRS WINDFOR stream](https://bmrs.elexon.co.uk/api-documentation/endpoint/datasets/WINDFOR/stream) – `startTime`, `publishTime`, `generation`. Only forecasts with horizon 0–48 hours are used.

## AI tools

AI tools were used to assist with implementation (e.g. boilerplate, API integration, charting). Analysis design, assumptions, and conclusions in the notebooks are the author’s own.

## Licence

Code and notebooks are for the purpose of this challenge submission.
