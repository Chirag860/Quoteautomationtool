# Quote Automation Tool

Upload a CAD file, choose the material and process, and get an itemised price for a custom manufactured part.

Pricing a custom part by hand means measuring the model, estimating machining time, and working out material, finish, setup and quantity discounts. This tool does those steps in the browser, then saves the result as a client quote.

![Quote builder](docs/screenshot.png)

## How it works

1. **Enter the client's details.**
2. **Add parts.** Upload a CAD file or type the dimensions, then choose material, process, finish, tolerance and quantity.
3. **Check the price.** The breakdown updates as you change the inputs.
4. **Review and save.** Print the quote, download it as JSON, or save it to your account.

## CAD support

| Format | How size and volume are found | 3D preview |
|---|---|---|
| STL (ASCII and binary) | Calculated from the mesh | Yes |
| OBJ | Calculated from the mesh | Yes |
| STEP, IGES | Rough estimate: bounding box of the points in the file, assumed 50% solid | No |

For meshes, volume is the sum of signed tetrahedron volumes and surface area is the sum of triangle areas. A 1–10 complexity score comes from the vertex count and the ratio of surface area to volume. Files are parsed in the browser and treated as millimetres.

## Pricing model

```text
unit cost  = (material + machining + labour + finish + setup / quantity) × tolerance factor
unit price = max(unit cost × (1 + markup), minimum price) × (1 − quantity discount)
```

- **Machining time** depends on volume, the material's machinability and the complexity score.
- **Materials:** aluminium, steel, stainless steel, brass, copper, titanium, ABS, PLA and nylon.
- **Processes:** CNC milling, CNC turning, FDM and SLA 3D printing, and sheet metal.
- **Tolerances:** ±0.1 mm to ±0.01 mm, with a factor of 1.0 to 2.5.
- **Quantity discounts:** 5% from 10 parts, up to 40% from 1,000 parts.

The rates are placeholder values, not calibrated against real shop quotes. Change them in [`src/utils/pricingUtils.ts`](src/utils/pricingUtils.ts).

## Tech stack

- **Frontend:** React 18, TypeScript, Vite, Three.js, Radix UI
- **Backend:** Node.js, Express, TypeScript
- **Database:** PostgreSQL (local or Supabase)
- **Accounts:** JWT sign-in, bcrypt password hashing, and quotes kept separate for each organisation

## Run it locally

You need Node.js, npm and PostgreSQL.

**1. Create the database**

```bash
git clone https://github.com/Chirag860/Quoteautomationtool.git
cd Quoteautomationtool
createdb quote_automation
psql -d quote_automation -f server/src/database/schema.sql
```

**2. Start the API**

```bash
cd server
npm install
cp .env.example .env
```

In `server/.env`, set `DATABASE_URL` to your database, for example `postgresql://postgres:<password>@localhost:5432/quote_automation`. Replace `JWT_SECRET` and `JWT_REFRESH_SECRET` with long random strings. Then run:

```bash
npm run dev
```

The API runs at `http://localhost:5001`.

**3. Start the web app** in a second terminal, from the project root:

```bash
npm install --legacy-peer-deps
npm run dev
```

Open `http://localhost:3000`, create an account and upload `test_cube.stl` to try it. The `--legacy-peer-deps` flag is needed because two of the 3D libraries expect different React versions.

To use Supabase instead of local PostgreSQL, see [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

## Project structure

```text
src/
  components/            Quote builder, CAD upload, 3D viewer
  utils/cadParser.ts     STL, OBJ, STEP and IGES parsing
  utils/pricingUtils.ts  Rates and pricing formula
server/src/
  controllers/           Sign-in and quote endpoints
  middleware/            Token checks, rate limiting, input checks
  database/schema.sql    PostgreSQL schema
```

## Limitations

- STEP and IGES prices are rough. Use STL or OBJ for a closer figure.
- Enter dimensions in millimetres. Centimetre and inch inputs are not fully converted yet.
- Prices are calculated in the browser and are not rechecked by the server.
- The 3D preview needs an internet connection to load its lighting.
- There is no automated test suite yet.

## Next steps

- Read real STEP geometry with a CAD kernel
- Calibrate the rates against real shop quotes
- Recalculate prices on the server, using the versioned pricing tables already in the schema
- PDF export and emailing quotes to clients
