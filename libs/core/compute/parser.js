// libs/core/compute/parser.js

/**
 * Deterministic formula parser.
 *
 * Responsibilities:
 * - tokenize formula expressions
 * - parse expression grammar
 * - produce canonical AST structure
 *
 * IMPORTANT:
 * Parser intentionally supports only
 * a small deterministic grammar.
 *
 * Supported:
 * - numbers
 * - field identifiers
 * - binary operators
 * - grouping
 * - builtin function calls
 *
 * IMPORTANT:
 * Parser does NOT:
 * - execute formulas
 * - resolve values
 * - normalize runtime data
 *
 * Parser output is pure AST only.
 */

/* ==================================
   PARSE EXPRESSION
================================== */

/**
 * Parse formula expression into AST.
 */
export function parse(
  expr
)
{
  const tokens =
    tokenize(expr);

  let i = 0;

  /* ----------------------------------
     TOKEN HELPERS
  ---------------------------------- */

  function peek()
  {
    return tokens[i];
  }

  function consume()
  {
    return tokens[i++];
  }

  /* ==================================
     EXPRESSION

     Supports:
     + -
  ================================== */

  function parseExpression()
  {
    let node =
      parseTerm();

    while (

      peek()?.type === "op" &&

      (

        peek().value === "+" ||

        peek().value === "-"
      )
    )
    {
      const op =
        consume().value;

      const right =
        parseTerm();

      node = {

        type:
          "binary",

        op,

        left:
          node,

        right
      };
    }

    return node;
  }

  /* ==================================
     TERM

     Supports:
     * /
  ================================== */

  function parseTerm()
  {
    let node =
      parseFactor();

    while (

      peek()?.type === "op" &&

      (

        peek().value === "*" ||

        peek().value === "/"
      )
    )
    {
      const op =
        consume().value;

      const right =
        parseFactor();

      node = {

        type:
          "binary",

        op,

        left:
          node,

        right
      };
    }

    return node;
  }

  /* ==================================
     FACTOR
  ================================== */

  function parseFactor()
  {
    const token =
      peek();

    if (!token)
    {
      return null;
    }

    /* --------------------------------
       NUMBER LITERAL
    -------------------------------- */

    if (token.type === "number")
    {
      consume();

      return {

        type:
          "number",

        value:
          token.value
      };
    }

    /* --------------------------------
       IDENTIFIER
    -------------------------------- */

    if (token.type === "id")
    {
      const id =
        consume().value;

      /* ----------------------------
         FUNCTION CALL
      ---------------------------- */

      if (peek()?.value === "(")
      {
        consume();

        const args = [];

        /* --------------------------
           ARGUMENT LIST
        -------------------------- */

        if (peek()?.value !== ")")
        {
          while (true)
          {
            args.push(
              parseExpression()
            );

            if (
              peek()?.value === ","
            )
            {
              consume();
              continue;
            }

            break;
          }
        }

        /* --------------------------
           CLOSING PARENTHESIS
        -------------------------- */

        if (peek()?.value !== ")")
        {
          throw new Error(
            "Expected )"
          );
        }

        consume();

        return {

          type:
            "call",

          name:
            id,

          args
        };
      }

      /* ----------------------------
         FIELD REFERENCE
      ---------------------------- */

      return {

        type:
          "field",

        id
      };
    }

    /* --------------------------------
       GROUPING
    -------------------------------- */

    if (token.value === "(")
    {
      consume();

      const node =
        parseExpression();

      if (peek()?.value !== ")")
      {
        throw new Error(
          "Expected )"
        );
      }

      consume();

      return node;
    }

    /* --------------------------------
       INVALID TOKEN
    -------------------------------- */

    throw new Error(
      "Unexpected token"
    );
  }

  /* ==================================
     PARSE ROOT
  ================================== */

  const ast =
    parseExpression();

  /* ----------------------------------
     TRAILING INPUT

     IMPORTANT:
     Entire token stream must be consumed.
  ---------------------------------- */

  if (i < tokens.length)
  {
    throw new Error(
      "Unexpected input"
    );
  }

  return ast;
}

/* ==================================
   TOKENIZER
================================== */

/**
 * Convert expression string into tokens.
 *
 * Supported token types:
 * - number
 * - id
 * - op
 * - range
 */
function tokenize(
  input
)
{
  const tokens = [];

  let i = 0;

  while (i < input.length)
  {
    const c =
      input[i];

    /* --------------------------------
       WHITESPACE
    -------------------------------- */

    if (/\s/.test(c))
    {
      i++;
      continue;
    }

    /* --------------------------------
       NUMBER
    -------------------------------- */

    if (/[0-9.]/.test(c))
    {
      let num = "";

      while (
        /[0-9.]/.test(input[i])
      )
      {
        num += input[i++];
      }

      tokens.push({

        type:
          "number",

        value:
          Number(num)
      });

      continue;
    }

    /* --------------------------------
       IDENTIFIER
    -------------------------------- */

    if (/[a-zA-Z]/.test(c))
    {
      let id = "";

      while (
        /[a-zA-Z0-9]/.test(
          input[i]
        )
      )
      {
        id += input[i++];
      }

      tokens.push({

        type:
          "id",

        value:
          id
      });

      continue;
    }

    /* --------------------------------
       OPERATORS
    -------------------------------- */

    if (
      "+-*/(),".includes(c)
    )
    {
      tokens.push({

        type:
          "op",

        value:
          c
      });

      i++;

      continue;
    }

    /* --------------------------------
       RANGE TOKEN
    -------------------------------- */

    if (c === ":")
    {
      tokens.push({

        type:
          "range",

        value:
          ":"
      });

      i++;

      continue;
    }

    /* --------------------------------
       INVALID CHARACTER
    -------------------------------- */

    throw new Error(
      "Invalid character: " + c
    );
  }

  return tokens;
}
