# foliomeasure

Portfolio measurement from price history: risk, crises, factors, currency and plain findings. foliomeasure is a local forwarding client for the hosted MCP service at folionomiq.com: it answers `tools/list` on your own machine from the captured tool definitions and forwards every call to the service, returning the answers exactly as they come back.

## The tools

- **`measure_portfolio`** — The full measurement of one portfolio in one call. Required: `holdings`.
- **`compare_portfolios`** — Two to eight separate portfolios on one shared window of prices. Required: `portfolios`.
- **`test_a_change`** — Any change to one portfolio, measured before it is made: current and proposed holdings side by side on the same prices. Required: `current`, `proposed`.
- **`search_symbols`** — Finds tickers from a name, part of a ticker or an ISIN, with the exchange of each listing. Required: `query`.
- **`validate_symbols`** — Checks tickers before a measurement. Required: `tickers`.
- **`portfolio_structure`** — How many independent bets a portfolio's holdings make, from how their prices moved together rather than how many tickers there are, and each holding's share of the risk beside its share of the money, over the full record and recent years. Required: `holdings`.
- **`look_through`** — The companies a portfolio owns through its funds, added up across funds. Required: `holdings`.
- **`past_crises`** — What past crises did to one portfolio held as it is today: 2008, 2020, 2022 and the others inside its price history. Required: `holdings`.
- **`portfolio_report`** — The written report on one portfolio, every figure numbered F1, F2… beside its method and window. Required: `holdings`.
- **`factor_exposure`** — How a portfolio's daily moves line up with four common patterns: the market, small versus large, value versus growth, momentum. Required: `holdings`.
- **`currency_effect`** — For a portfolio held in one currency but priced partly in others: how much is outside the base currency, and what exchange rates added to growth, volatility and the worst fall, against the same holdings currency-hedged. Required: `holdings`.
- **`health_axes`** — One portfolio read along three separate questions: what its risk is built from, how it behaved when markets broke, and what it returned for the risk taken, each with its own figures and no overall score. Required: `holdings`.
- **`sweep_holding`** — One holding already in the portfolio, measured at every weight from none to all, the rest of the money shared out in proportion: volatility, its share of the risk and the number of independent bets at each point. Required: `holdings`, `ticker`.
- **`reverse_stress`** — Starts from a loss the reader names and finds the least extreme combination of market moves that would cause it on this portfolio, beside the worst each move actually did in the record; also each single company on its own. Required: `holdings`.
- **`return_history`** — What one portfolio returned over its record: growth per year before and after inflation, best and worst months and years, every 12-month stretch, returns by month and year, and weight drift between rebalances. Required: `holdings`.
- **`plain_findings`** — Three or four plain sentences about one portfolio, how its risk is built and its worst historical fall, each with its window. Required: `holdings`.
- **`last_price`** — The latest daily close for each ticker, in its own currency and in the base currency, with the date. Required: `tickers`.
- **`asset_info`** — One fund or share on its own: name, type, exchange, yearly cost when published, measured return, volatility and worst fall, and for a fund its largest holdings and sectors. Required: `ticker`.
- **`monthly_plan`** — The same amount bought on the first trading day of each month, replayed on a portfolio's own history with dividends reinvested: what it became against what was put in, the deepest point below the money put in, and the same plan from every possible starting January. Required: `holdings`, `monthly`.
- **`walk_forward`** — Whether re-optimising an allocation would have helped: fit on the years before each date, hold on prices not yet seen, repeat, and compare with the portfolio held and with equal weights. Required: `tickers`.
- **`check_before_you_buy`** — Before adding one new holding to a portfolio: how much of it is already owned through the current funds, whether it adds an independent bet, what past crises would have done with it, and a decision sheet with three columns: now, the same money kept as cash, the money in the new holding. Required: `holdings`, `add`, `amount`.
- **`living_off_it`** — A yearly withdrawal, raised with real inflation, replayed from every start month the history allows: how many starts lasted the full span, how many ran out and when, the lowest point from the worst start, and the highest yearly rate that ran out from no start in the record. Required: `holdings`, `withdrawal`.

## Install and run

As an MCP server via npm:

```bash
npx -y @reneturcios/foliomeasure mcp
```

MCP client configuration:

```json
{
  "mcpServers": {
    "foliomeasure": {
      "command": "npx",
      "args": ["-y", "@reneturcios/foliomeasure", "mcp"]
    }
  }
}
```

As a container:

```bash
docker run -i ghcr.io/cloudcorprecords/foliomeasure
docker run --rm ghcr.io/cloudcorprecords/foliomeasure measure_portfolio '<json-args>'
```

## CLI

One binary serves both the command line and the MCP server. Each tool is a subcommand taking a single JSON string with that tool's arguments:

```bash
foliomeasure measure_portfolio '{"holdings":{}}'
foliomeasure compare_portfolios '{"portfolios":{}}'
foliomeasure --version
```

Exit codes: `0` when the forwarded call succeeds, `1` when the upstream result is an error, and `2` for usage problems such as an unknown subcommand or a malformed JSON argument.

## Configuration

- `FOLIOMEASURE_MCP_URL` — Overrides the upstream endpoint. The default is the pinned hosted endpoint, `https://folionomiq.com/mcp`. (The override variable is a reconstruction added by this rebuild.)

The upstream registry record declares no headers on its remote, so foliomeasure sends no authentication header of any kind — the calls are keyless.

Upstream failures — a JSON-RPC error from the service, a non-2xx response, an unreadable body, or a request that fails outright — are reported to the caller as an error result whose text starts with `foliomeasure error:`.

## How forwarding works

The first forwarded call opens a session: an `initialize` request (protocol version `2025-03-26`), followed by a `notifications/initialized` notification, then the `tools/call` itself. If the service answers the initialize request with an `Mcp-Session-Id` header, that value is carried on every later request, and the open session is reused for the rest of the process. Replies are accepted either as plain JSON or as server-sent events. Successful results pass through verbatim, including any `isError` flag and any extra fields the service includes. The kept captured surface is 22 tools.

## Development

```bash
npm install
npm run build   # tsc -> dist/ (dist/cli.js is the bin)
npm test        # tsx --test test/*.test.ts — stubbed upstream, no network
npm run dev     # run the CLI from source
```

The test suite checks the served tool list against the captured fixture, exercises the session handshake and its reuse, asserts that no `Authorization` header is sent under any environment, and verifies that arguments go upstream untouched and results come back untouched.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Rene Turcios.
