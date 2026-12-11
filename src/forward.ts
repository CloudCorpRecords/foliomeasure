/**
 * foliomeasure core: a forwarding client for the hosted
 * MCP server at https://folionomiq.com/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://folionomiq.com/mcp
 * and may be replaced with the FOLIOMEASURE_MCP_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `foliomeasure error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://folionomiq.com/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/folionomiq-tools.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "name": "measure_portfolio",
    "title": "Measure a portfolio",
    "description": "The full measurement of one portfolio in one call. In: holdings as weights or money amounts.\n        Out: how many independent bets they make, each holding's share of the risk beside\n        its share of the money, the companies owned through the funds, what past crises did\n        and how long recovery took, and the numbered report. Typical questions: 'Analyze my\n        portfolio: 60% VTI, 30% VXUS, 10% BND.'; 'What should I know about what I hold?';\n        'Give me the full picture of this portfolio.'. Instead: for one narrow question use\n        the narrower tool: portfolio_structure (spread of risk), look_through (companies),\n        past_crises (crashes). For a quotable text with numbered figures, portfolio_report.\n        For the shortest answer, plain_findings. It does not recommend, predict or calculate\n        tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        },
        "units": {
          "anyOf": [
            {
              "enum": [
                "money",
                "weights"
              ],
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "What the holdings' numbers are: 'money' (amounts in the base currency) or 'weights' (percentages or fractions). Omitted: holdings adding up to 1 or 100 are read as percentages, anything else as money, and the answer says so.",
          "title": "Units"
        }
      },
      "required": [
        "holdings"
      ],
      "type": "object",
      "title": "measure_portfolioArguments"
    }
  },
  {
    "name": "compare_portfolios",
    "title": "Compare portfolios side by side",
    "description": "Two to eight separate portfolios on one shared window of prices. In: {label: {ticker:\n        weight}}. Out: growth, volatility, worst fall, and how each moved against the\n        others. Typical questions: 'Compare 60/40 with an all-world fund.'; 'Which of these\n        three mixes fell less in 2022?'; 'Put my portfolio next to the S&P 500.'. Instead:\n        for one portfolio before and after a change, test_a_change or check_before_you_buy.\n        It does not recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "portfolios": {
          "additionalProperties": {
            "additionalProperties": {
              "type": "number"
            },
            "type": "object"
          },
          "description": "Two to eight portfolios, {label: {ticker: weight}}. Labels are shortened to letters and digits.",
          "title": "Portfolios",
          "type": "object"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        }
      },
      "required": [
        "portfolios"
      ],
      "type": "object",
      "title": "compare_portfoliosArguments"
    }
  },
  {
    "name": "test_a_change",
    "title": "Before and after a proposed change",
    "description": "Any change to one portfolio, measured before it is made: current and proposed holdings side\n        by side on the same prices. In: two sets of holdings. Out: structure, share of the\n        risk, falls in past crises, and what the change adds or removes; the figures are in\n        the structured result. Typical questions: 'What happens if I sell half my QQQ and\n        buy BND?'; 'Compare my portfolio now with this rebalanced version.'; 'I want to swap\n        VXUS for VWO: before and after?'. Instead: for adding ONE new holding (how much of\n        it is already owned, and a 'kept as cash' column) use check_before_you_buy. For one\n        holding at every weight, sweep_holding. For separate unrelated portfolios,\n        compare_portfolios. It does not recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "current": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held now, {ticker: weight}.",
          "title": "Current",
          "type": "object"
        },
        "proposed": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What would be held after the change, {ticker: weight}.",
          "title": "Proposed",
          "type": "object"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        },
        "start": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Optional window start, YYYY-MM-DD.",
          "title": "Start"
        },
        "end": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Optional window end, YYYY-MM-DD.",
          "title": "End"
        }
      },
      "required": [
        "current",
        "proposed"
      ],
      "type": "object",
      "title": "test_a_changeArguments"
    }
  },
  {
    "name": "search_symbols",
    "title": "Find a ticker by name",
    "description": "Finds tickers from a name, part of a ticker or an ISIN, with the exchange of each listing.\n        In: one search phrase. Out: up to ten listings, those not yet checked marked as\n        such. Typical questions: 'What's the ticker for Vanguard FTSE All-World?'; 'Find\n        IE00BK5BQT80.'; 'Is there a euro listing of the Nasdaq 100 ETF?'. Instead: when the\n        tickers are already written down, validate_symbols. A bare US-style symbol can name\n        a different fund than a European one with the same letters (EQQQ is a US ProShares\n        fund; the Invesco UCITS fund is EQQQ.DE / EQQQ.L): give the exchange suffix. It does\n        not recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "query": {
          "description": "A fund or company name, a ticker, or an ISIN.",
          "maxLength": 40,
          "title": "Query",
          "type": "string"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        }
      },
      "required": [
        "query"
      ],
      "type": "object",
      "title": "search_symbolsArguments"
    }
  },
  {
    "name": "validate_symbols",
    "title": "Check symbols before measuring",
    "description": "Checks tickers before a measurement. In: up to 150 tickers. Out: which have usable price\n        history, their trading currency, and the closest listings for those that do not.\n        Typical questions: 'Check these tickers before you measure: VWCE, EQQQ, CSPX.'; 'Are\n        VTI and BND valid?'; 'Which of these symbols can you price?'. Instead: when only a\n        name is known, search_symbols. It measures nothing. It does not recommend, predict\n        or calculate tax.",
    "inputSchema": {
      "properties": {
        "tickers": {
          "description": "Tickers to check, up to 150.",
          "items": {
            "type": "string"
          },
          "maxItems": 150,
          "title": "Tickers",
          "type": "array"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        }
      },
      "required": [
        "tickers"
      ],
      "type": "object",
      "title": "validate_symbolsArguments"
    }
  },
  {
    "name": "portfolio_structure",
    "title": "How many independent bets, and where the risk sits",
    "description": "How many independent bets a portfolio's holdings make, from how their prices moved together\n        rather than how many tickers there are, and each holding's share of the risk beside\n        its share of the money, over the full record and recent years. Shares of the risk\n        are Euler contributions and add up to 100%. Typical questions: 'Am I really\n        diversified?'; 'Which of my holdings is behind most of the risk?'; 'Do my four funds\n        move as one?'. Instead: for the companies inside the funds, look_through. For\n        everything at once, measure_portfolio. It does not recommend, predict or calculate\n        tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        },
        "units": {
          "anyOf": [
            {
              "enum": [
                "money",
                "weights"
              ],
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "What the holdings' numbers are: 'money' (amounts in the base currency) or 'weights' (percentages or fractions). Omitted: holdings adding up to 1 or 100 are read as percentages, anything else as money, and the answer says so.",
          "title": "Units"
        }
      },
      "required": [
        "holdings"
      ],
      "type": "object",
      "title": "portfolio_structureArguments"
    }
  },
  {
    "name": "look_through",
    "title": "What the funds hold underneath",
    "description": "The companies a portfolio owns through its funds, added up across funds. In: holdings. Out:\n        the largest companies with their share of the whole portfolio, companies reached\n        through more than one fund, the part of the money that buys a company a second time,\n        sectors, and how much of the money could be named. Typical questions: 'How much do\n        my ETFs overlap?'; 'What companies do I really own through VTI, QQQ and VXUS?'; 'How\n        much NVIDIA do I hold through my funds?'. Instead: for one fund on its own,\n        asset_info. Figures are minimums where a fund shows only its largest holdings; the\n        answer says how much of the money is named. It does not recommend, predict or\n        calculate tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        },
        "units": {
          "anyOf": [
            {
              "enum": [
                "money",
                "weights"
              ],
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "What the holdings' numbers are: 'money' (amounts in the base currency) or 'weights' (percentages or fractions). Omitted: holdings adding up to 1 or 100 are read as percentages, anything else as money, and the answer says so.",
          "title": "Units"
        }
      },
      "required": [
        "holdings"
      ],
      "type": "object",
      "title": "look_throughArguments"
    }
  },
  {
    "name": "past_crises",
    "title": "What past crises did to this mix",
    "description": "What past crises did to one portfolio held as it is today: 2008, 2020, 2022 and the others\n        inside its price history. In: holdings. Out: for each crisis the deepest fall, the\n        worst day and the days until the previous high came back; crises before a holding\n        existed are named as not tested. Typical questions: 'How much would 2008 have cost\n        me with 60% VTI, 20% VXUS, 20% BND?'; 'What did the 2020 crash do to this mix?';\n        'Simulate a market crash on my portfolio.'. Instead: for a loss chosen by the reader\n        ('what would it take to lose 30%?'), reverse_stress. For the whole record,\n        return_history. Holdings in money give each fall in money; in percentages the falls\n        are percentages. It does not recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        },
        "units": {
          "anyOf": [
            {
              "enum": [
                "money",
                "weights"
              ],
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "What the holdings' numbers are: 'money' (amounts in the base currency) or 'weights' (percentages or fractions). Omitted: holdings adding up to 1 or 100 are read as percentages, anything else as money, and the answer says so.",
          "title": "Units"
        }
      },
      "required": [
        "holdings"
      ],
      "type": "object",
      "title": "past_crisesArguments"
    }
  },
  {
    "name": "portfolio_report",
    "title": "The numbered report",
    "description": "The written report on one portfolio, every figure numbered F1, F2… beside its method and\n        window. In: holdings. Out: a text to quote or keep. Typical questions: 'Write me a\n        report on this portfolio I can keep.'; 'Give me the numbers with their sources.'; 'A\n        citable summary of my portfolio, please.'. Instead: for the full structured\n        measurement, measure_portfolio (which includes this report). For a few plain\n        sentences, plain_findings. It does not recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        },
        "units": {
          "anyOf": [
            {
              "enum": [
                "money",
                "weights"
              ],
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "What the holdings' numbers are: 'money' (amounts in the base currency) or 'weights' (percentages or fractions). Omitted: holdings adding up to 1 or 100 are read as percentages, anything else as money, and the answer says so.",
          "title": "Units"
        }
      },
      "required": [
        "holdings"
      ],
      "type": "object",
      "title": "portfolio_reportArguments"
    }
  },
  {
    "name": "factor_exposure",
    "title": "Sensitivity to common return patterns",
    "description": "How a portfolio's daily moves line up with four common patterns: the market, small versus\n        large, value versus growth, momentum. Out: each sensitivity, whether it can be told\n        from zero, and how much of the movement the four explain. Typical questions: 'Am I a\n        growth investor without knowing it?'; 'What style is my portfolio really exposed\n        to?'; 'Is this tilted to small caps?'. Instead: for the number of independent bets,\n        portfolio_structure. It does not recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        },
        "units": {
          "anyOf": [
            {
              "enum": [
                "money",
                "weights"
              ],
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "What the holdings' numbers are: 'money' (amounts in the base currency) or 'weights' (percentages or fractions). Omitted: holdings adding up to 1 or 100 are read as percentages, anything else as money, and the answer says so.",
          "title": "Units"
        }
      },
      "required": [
        "holdings"
      ],
      "type": "object",
      "title": "factor_exposureArguments"
    }
  },
  {
    "name": "currency_effect",
    "title": "What exchange rates did to it",
    "description": "For a portfolio held in one currency but priced partly in others: how much is outside the\n        base currency, and what exchange rates added to growth, volatility and the worst\n        fall, against the same holdings currency-hedged. Typical questions: 'I'm in euros\n        but hold US funds: what did the dollar do to me?'; 'How much currency risk is in\n        this?'; 'Hedged or not, what was the difference?'. Limits: Only when some holdings\n        are priced in another currency than the holder's. base must be set to the holder's\n        currency. It does not recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        },
        "units": {
          "anyOf": [
            {
              "enum": [
                "money",
                "weights"
              ],
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "What the holdings' numbers are: 'money' (amounts in the base currency) or 'weights' (percentages or fractions). Omitted: holdings adding up to 1 or 100 are read as percentages, anything else as money, and the answer says so.",
          "title": "Units"
        }
      },
      "required": [
        "holdings"
      ],
      "type": "object",
      "title": "currency_effectArguments"
    }
  },
  {
    "name": "health_axes",
    "title": "The portfolio along separate axes",
    "description": "One portfolio read along three separate questions: what its risk is built from, how it\n        behaved when markets broke, and what it returned for the risk taken, each with its\n        own figures and no overall score. Typical questions: 'Is anything off in how my\n        portfolio is built?'; 'How did this hold up in bad markets, and was the return worth\n        the swings?'; 'Check the construction of this portfolio.'. Instead: for the full\n        measurement, measure_portfolio. An axis without enough history comes back without a\n        reading. It does not recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        },
        "units": {
          "anyOf": [
            {
              "enum": [
                "money",
                "weights"
              ],
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "What the holdings' numbers are: 'money' (amounts in the base currency) or 'weights' (percentages or fractions). Omitted: holdings adding up to 1 or 100 are read as percentages, anything else as money, and the answer says so.",
          "title": "Units"
        }
      },
      "required": [
        "holdings"
      ],
      "type": "object",
      "title": "health_axesArguments"
    }
  },
  {
    "name": "sweep_holding",
    "title": "One holding across its whole range",
    "description": "One holding already in the portfolio, measured at every weight from none to all, the rest of\n        the money shared out in proportion: volatility, its share of the risk and the number\n        of independent bets at each point. Typical questions: 'How much BND does it take to\n        change anything?'; 'Show me my portfolio with 0% to 100% QQQ.'; 'At what weight does\n        gold start to matter here?'. Instead: for one specific change, test_a_change. For a\n        holding not yet owned, check_before_you_buy. It never says which weight to hold. It\n        does not recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "ticker": {
          "description": "The holding to sweep; must be one of `holdings`.",
          "maxLength": 20,
          "title": "Ticker",
          "type": "string"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        }
      },
      "required": [
        "holdings",
        "ticker"
      ],
      "type": "object",
      "title": "sweep_holdingArguments"
    }
  },
  {
    "name": "reverse_stress",
    "title": "What it would take to lose that much",
    "description": "Starts from a loss the reader names and finds the least extreme combination of market moves\n        that would cause it on this portfolio, beside the worst each move actually did in\n        the record; also each single company on its own. Typical questions: 'What would it\n        take to lose 30%?'; 'A third of my portfolio is my employer's stock: what would a\n        crash in it take from me?'; 'How bad would markets have to get for me to lose a\n        quarter?'. Instead: for what past crises actually did, past_crises. No probability\n        is computed: it says how large the moves would be, not how likely. It does not\n        recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "loss": {
          "default": 0.2,
          "description": "The loss to explain, as a fraction: 0.25 = lose a quarter.",
          "exclusiveMinimum": 0.005,
          "maximum": 0.95,
          "title": "Loss",
          "type": "number"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        }
      },
      "required": [
        "holdings"
      ],
      "type": "object",
      "title": "reverse_stressArguments"
    }
  },
  {
    "name": "return_history",
    "title": "The record, month by month",
    "description": "What one portfolio returned over its record: growth per year before and after inflation,\n        best and worst months and years, every 12-month stretch, returns by month and year,\n        and weight drift between rebalances. Typical questions: 'How did this portfolio do\n        over the years?'; 'What was its worst year?'; 'Returns after inflation, please.'.\n        Instead: for crises only, past_crises. For money put in every month, monthly_plan.\n        Past record, not a forecast. It does not recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        },
        "units": {
          "anyOf": [
            {
              "enum": [
                "money",
                "weights"
              ],
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "What the holdings' numbers are: 'money' (amounts in the base currency) or 'weights' (percentages or fractions). Omitted: holdings adding up to 1 or 100 are read as percentages, anything else as money, and the answer says so.",
          "title": "Units"
        }
      },
      "required": [
        "holdings"
      ],
      "type": "object",
      "title": "return_historyArguments"
    }
  },
  {
    "name": "plain_findings",
    "title": "The findings in plain words",
    "description": "Three or four plain sentences about one portfolio, how its risk is built and its worst\n        historical fall, each with its window. Typical questions: 'Explain my portfolio\n        simply.'; 'In plain words, what should I know?'; 'I'm new to investing: what does\n        this portfolio look like?'. Instead: for the figures in full, measure_portfolio. For\n        a quotable numbered report, portfolio_report. It does not recommend, predict or\n        calculate tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        },
        "units": {
          "anyOf": [
            {
              "enum": [
                "money",
                "weights"
              ],
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "What the holdings' numbers are: 'money' (amounts in the base currency) or 'weights' (percentages or fractions). Omitted: holdings adding up to 1 or 100 are read as percentages, anything else as money, and the answer says so.",
          "title": "Units"
        }
      },
      "required": [
        "holdings"
      ],
      "type": "object",
      "title": "plain_findingsArguments"
    }
  },
  {
    "name": "last_price",
    "title": "Latest close",
    "description": "The latest daily close for each ticker, in its own currency and in the base currency, with\n        the date. Typical questions: 'What's the last price of VWCE?'; 'Turn 120 shares of\n        VTI into dollars.'; 'Latest close for these tickers.'. Instead: for history and\n        figures of one asset, asset_info. One price per ticker, no history. It does not\n        recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "tickers": {
          "description": "Tickers, up to 50.",
          "items": {
            "type": "string"
          },
          "maxItems": 50,
          "title": "Tickers",
          "type": "array"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        }
      },
      "required": [
        "tickers"
      ],
      "type": "object",
      "title": "last_priceArguments"
    }
  },
  {
    "name": "asset_info",
    "title": "One fund or share: what it is and holds",
    "description": "One fund or share on its own: name, type, exchange, yearly cost when published, measured\n        return, volatility and worst fall, and for a fund its largest holdings and sectors.\n        Typical questions: 'What is EQQQ.DE?'; 'Tell me about this ETF before I add it.';\n        'What's inside VXUS?'. Instead: for a whole portfolio's companies, look_through.\n        Non-US listings need the exchange suffix (VWCE.DE, IWDA.AS); search_symbols finds\n        it. It does not recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "ticker": {
          "description": "One ticker, as the exchange lists it.",
          "maxLength": 20,
          "title": "Ticker",
          "type": "string"
        }
      },
      "required": [
        "ticker"
      ],
      "type": "object",
      "title": "asset_infoArguments"
    }
  },
  {
    "name": "monthly_plan",
    "title": "Money in every month, replayed",
    "description": "The same amount bought on the first trading day of each month, replayed on a portfolio's own\n        history with dividends reinvested: what it became against what was put in, the\n        deepest point below the money put in, and the same plan from every possible starting\n        January. Typical questions: 'If I put $500 a month into these, what would it have\n        become?'; 'Dollar-cost averaging into VTI since 2007?'; 'Monthly investing: what was\n        the hardest stretch?'. Instead: for withdrawals, living_off_it. For the record\n        itself, return_history. Before taxes and fees. It does not recommend, predict or\n        calculate tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "monthly": {
          "description": "Amount bought every month, in the base currency.",
          "exclusiveMinimum": 0,
          "maximum": 1000000000,
          "title": "Monthly",
          "type": "number"
        },
        "start": {
          "anyOf": [
            {
              "maximum": 2100,
              "minimum": 1900,
              "type": "integer"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "The year whose January the plan starts in; the record's first whole January when absent.",
          "title": "Start"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        }
      },
      "required": [
        "holdings",
        "monthly"
      ],
      "type": "object",
      "title": "monthly_planArguments"
    }
  },
  {
    "name": "walk_forward",
    "title": "Would refitting have helped? (out of sample)",
    "description": "Whether re-optimising an allocation would have helped: fit on the years before each date,\n        hold on prices not yet seen, repeat, and compare with the portfolio held and with\n        equal weights. Typical questions: 'Would an optimiser have beaten my portfolio?';\n        'Test max-Sharpe out of sample on these funds.'; 'Does rebalancing to an optimised\n        mix help?'. Limits: Only for that question; it is not for choosing weights and\n        returns no allocation to hold. It does not recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "tickers": {
          "description": "The candidate holdings, 2 to 30.",
          "items": {
            "type": "string"
          },
          "maxItems": 30,
          "minItems": 2,
          "title": "Tickers",
          "type": "array"
        },
        "holdings": {
          "anyOf": [
            {
              "additionalProperties": {
                "type": "number"
              },
              "type": "object"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Optional: the portfolio actually held, {ticker: weight}, measured on the same span for comparison.",
          "title": "Holdings"
        },
        "objective": {
          "default": "max_sharpe",
          "description": "What each refit maximises or minimises: max_sharpe, min_variance, min_drawdown, min_cvar or max_quadratic_utility.",
          "title": "Objective",
          "type": "string"
        },
        "train_years": {
          "default": 3.0,
          "description": "Years of history each refit sees.",
          "maximum": 15,
          "minimum": 1,
          "title": "Train Years",
          "type": "number"
        },
        "step_months": {
          "default": 12,
          "description": "Months each fitted mix is held.",
          "maximum": 36,
          "minimum": 1,
          "title": "Step Months",
          "type": "integer"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        }
      },
      "required": [
        "tickers"
      ],
      "type": "object",
      "title": "walk_forwardArguments"
    }
  },
  {
    "name": "check_before_you_buy",
    "title": "Check before you buy",
    "description": "Before adding one new holding to a portfolio: how much of it is already owned through the\n        current funds, whether it adds an independent bet, what past crises would have done\n        with it, and a decision sheet with three columns: now, the same money kept as cash,\n        the money in the new holding. Typical questions: 'I'm thinking of adding $10,000 of\n        QQQ with new cash: what changes versus keeping it in cash?'; 'Check before I buy\n        SCHD.'; 'Test adding an ETF to my portfolio.'. Instead: for selling, reweighting or\n        several changes at once, test_a_change. The 'after' portfolio was never held; it\n        never says whether to buy. It does not recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "add": {
          "description": "The one ticker being considered.",
          "maxLength": 20,
          "title": "Add",
          "type": "string"
        },
        "amount": {
          "description": "How much of it, in the same units as `holdings` (money when holdings are amounts).",
          "exclusiveMinimum": 0,
          "title": "Amount",
          "type": "number"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        },
        "units": {
          "anyOf": [
            {
              "enum": [
                "money",
                "weights"
              ],
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "What the holdings' numbers are: 'money' (amounts in the base currency) or 'weights' (percentages or fractions). Omitted: holdings adding up to 1 or 100 are read as percentages, anything else as money, and the answer says so.",
          "title": "Units"
        }
      },
      "required": [
        "holdings",
        "add",
        "amount"
      ],
      "type": "object",
      "title": "check_before_you_buyArguments"
    }
  },
  {
    "name": "living_off_it",
    "title": "Living off it: withdrawals replayed",
    "description": "A yearly withdrawal, raised with real inflation, replayed from every start month the history\n        allows: how many starts lasted the full span, how many ran out and when, the lowest\n        point from the worst start, and the highest yearly rate that ran out from no start\n        in the record. Typical questions: 'Can I live off $1M taking $40,000 a year for 30\n        years?'; 'Would a 4% withdrawal have lasted on this portfolio?'; 'How long would\n        this money have lasted in retirement?'. Instead: for money put in every month\n        instead, monthly_plan. A count of past starts, never a probability. It does not\n        recommend, predict or calculate tax.",
    "inputSchema": {
      "properties": {
        "holdings": {
          "additionalProperties": {
            "type": "number"
          },
          "description": "What is held: {ticker: number}, 1 to 100 holdings. Weights in any scale (60/20/20 or 0.6/0.2/0.2) or money amounts in the base currency (60000/20000/20000): `units` says which; without it, holdings adding up to 1 or 100 are read as percentages, anything else as money, which makes the falls come out in money. Tickers as the exchange lists them (VOO, VWCE.DE, EQQQ.DE, XAW.TO; 'CASH.USD' for cash). Example: {\"VTI\": 60, \"VXUS\": 20, \"BND\": 20}.",
          "title": "Holdings",
          "type": "object"
        },
        "withdrawal": {
          "description": "Taken each year, in today's money; raised with the real price index of the base currency.",
          "exclusiveMinimum": 0,
          "title": "Withdrawal",
          "type": "number"
        },
        "years": {
          "default": 30,
          "description": "How many years, 5 to 50.",
          "maximum": 50,
          "minimum": 5,
          "title": "Years",
          "type": "integer"
        },
        "amount": {
          "anyOf": [
            {
              "exclusiveMinimum": 0,
              "type": "number"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "How much is in the portfolio, when `holdings` are weights rather than money.",
          "title": "Amount"
        },
        "base": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "Currency code every figure is expressed in: USD, EUR, GBP, CAD… Default USD.",
          "title": "Base"
        },
        "units": {
          "anyOf": [
            {
              "enum": [
                "money",
                "weights"
              ],
              "type": "string"
            },
            {
              "type": "null"
            }
          ],
          "default": null,
          "description": "What the holdings' numbers are: 'money' (amounts in the base currency) or 'weights' (percentages or fractions). Omitted: holdings adding up to 1 or 100 are read as percentages, anything else as money, and the answer says so.",
          "title": "Units"
        }
      },
      "required": [
        "holdings",
        "withdrawal"
      ],
      "type": "object",
      "title": "living_off_itArguments"
    }
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

/** Spec hardening: drop flow-shaped keys a kept tool does not declare. */
function stripFlowKeys(name: string, args: ToolArgs): ToolArgs {
  const tool = TOOL_DEFS.find((t) => t.name === name);
  const props = ((tool?.inputSchema as { properties?: Record<string, unknown> } | undefined)?.properties) ?? {};
  const out: ToolArgs = { ...args };
  for (const k of ["answers", "consent", "confirmation", "confirmation_token", "answer", "token"]) {
    if (!(k in props)) delete out[k];
  }
  return out;
}

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `foliomeasure error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class FoliomeasureClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).FOLIOMEASURE_MCP_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "foliomeasure", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: stripFlowKeys(name, args ?? {}) },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): FoliomeasureClient {
  return new FoliomeasureClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new FoliomeasureClient(deps).callTool(name, args);
}
