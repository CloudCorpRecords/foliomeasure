# Changelog

## 0.1.0 (2026-12-10)

- First release: a forwarding client for the hosted com.folionomiq/folionomiq MCP server (v1.6.0). All captured tools are answered locally for tools/list, and every tools/call is forwarded upstream over a streamable-HTTP JSON-RPC session (initialize, notifications/initialized, tools/call, honouring the Mcp-Session-Id header when the upstream issues one).
- Tools: `measure_portfolio`, `compare_portfolios`, `test_a_change`, `search_symbols`, `validate_symbols`, `portfolio_structure`, `look_through`, `past_crises`, `portfolio_report`, `factor_exposure`, `currency_effect`, `health_axes`, `sweep_holding`, `reverse_stress`, `return_history`, `plain_findings`, `last_price`, `asset_info`, `monthly_plan`, `walk_forward`, `check_before_you_buy`, `living_off_it` — the kept captured surface, 22 tools.
- Upstream results pass through verbatim, including the isError flag; upstream failures surface as `foliomeasure error:` text results.
- One bin serves the CLI (one subcommand per tool, plus `--version`) and the stdio MCP server (`mcp` subcommand). The registry record declares no headers on the remote, so no auth header is ever sent.
