/** @typedef {function(string): boolean} TitleMatcher */
/** @typedef {function(TitleFilterRule): TitleMatcher} TitleRuleCompiler */
/** @typedef {(string|function(TitleRuleCompiler): TitleMatcher)} TitleFilterRule */

/**
 * Logical AND predicate for title filter rules.
 * @param {...TitleFilterRule} rules
 * @return {TitleFilterRule}
 */
function AND(...rules) {
  return compile => {
    if (!rules.length)
      throw new Error("AND requires at least one rule");
    const matchers = rules.map(compile);
    return title => matchers.every(matches => matches(title));
  };
}

/**
 * Logical OR predicate for title filter rules.
 * @param {...TitleFilterRule} rules
 * @return {TitleFilterRule}
 */
function OR(...rules) {
  return compile => {
    if (!rules.length)
      throw new Error("OR requires at least one rule");
    const matchers = rules.map(compile);
    return title => matchers.some(matches => matches(title));
  };
}

/**
 * Logical NOT predicate for a title filter rule.
 * @param {TitleFilterRule} rule
 * @return {TitleFilterRule}
 */
function NOT(rule) {
  return compile => {
    const matches = compile(rule);
    return title => !matches(title);
  };
}

/**
 * Compiles the title rule predicates once and returns a predicate that accepts any matching rule.
 * @param {TitleFilterRule[]} rules Title filter rules.
 * @return {TitleMatcher} Predicate over the cleaned event title.
 */
function compileTitleFilters(rules) {
  if (!Array.isArray(rules) || !rules.length)
    throw new Error("titleFilters must contain at least one rule");

  const patterns = new Map();
  function compile(rule) {
    // Compile a subrule
    if (typeof rule === "function")
      return rule(compile);
    // Compile a string rule into a regex matcher
    if (typeof rule !== "string" || !rule.length)
      throw new Error("Expected a non-empty regex string or a rule built with AND, OR, or NOT");
    if (!patterns.has(rule))
      patterns.set(rule, new RegExp(rule, "iu"));
    const pattern = patterns.get(rule);
    return title => pattern.test(title);
  }

  return OR(...rules)(compile);
}
