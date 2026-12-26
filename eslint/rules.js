const HOOK_CALL = "CallExpression[callee.name=/^use[A-Z]/]";
const TYPE_CONTEXTS = new Set([
  "TSMappedType",
  "TSTemplateLiteralType",
  "TSTypeParameterInstantiation",
]);

function restrict(selector, message) {
  return {
    create(context) {
      return {
        [selector](node) {
          context.report({ node, message });
        },
      };
    },
  };
}

function isStringLiteralType(type) {
  return (
    type.type === "TSLiteralType" && typeof type.literal.value === "string"
  );
}

export const rules = {
  "call-argument-keyword": restrict(
    "CallExpression > :matches(AwaitExpression, NewExpression, YieldExpression, UnaryExpression[operator=/^(typeof|void|delete)$/]).arguments",
    "Compute this into a `const` first, then pass that.",
  ),

  "config-function": restrict(
    ":matches(Program, Program > ExportNamedDeclaration) > FunctionDeclaration",
    "Config files hold only data. Move this function to `src/core`.",
  ),

  "config-name": restrict(
    "Program > ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[id.name=/[a-z]/]",
    "Name values exported from a config file in SCREAMING_SNAKE_CASE.",
  ),

  "constant-alias": restrict(
    "VariableDeclaration[kind='const'] > VariableDeclarator[id.type='Identifier'][init.type='Identifier'][init.name=/^[A-Z][A-Z0-9_]*$/]",
    "Use the original constant instead of redeclaring it under another name.",
  ),

  "css-class-case": restrict(
    "MemberExpression[object.name='styles'] > Identifier.property[name=/^[a-z]+[A-Z]/]",
    'CSS module classes are kebab-case: `styles["tank-image"]`.',
  ),

  "destructure-copy": restrict(
    "VariableDeclarator[id.type='ObjectPattern'][init.type=/^(Identifier|MemberExpression)$/]:not([init.name='props'], [init.object.name='Astro'], :has(ObjectPattern > RestElement))",
    "Don't copy fields out of an existing object. Read them where they are used.",
  ),

  "destructure-nested-props": restrict(
    ":function[id.name=/^[A-Z]/] > ObjectPattern > Property > ObjectPattern",
    "Destructure props one level deep. Take the prop whole and read its fields where they are used.",
  ),

  iife: restrict(
    "CallExpression[callee.type=/^(ArrowFunctionExpression|FunctionExpression)$/]",
    "Give the body a named function and call it instead.",
  ),

  "infinite-for": restrict(
    "ForStatement[init=null][test=null][update=null]",
    "Write infinite loops as `while (true)`.",
  ),

  "jsx-aria-label": restrict(
    "JSXAttribute[name.name=/^aria-label(ledby)?$/]",
    "Don't add `aria-label` or `aria-labelledby` for now.",
  ),

  "jsx-vector-sub-prop": restrict(
    "JSXAttribute[name.name=/^(position|rotation|scale)-[xyz]$/]",
    "Set the whole vector as an array, with zeros on the other axes.",
  ),

  "map-get-undefined": restrict(
    "BinaryExpression[operator=/^[!=]==$/][right.type='Identifier'][right.name='undefined'] > CallExpression.left[callee.property.name='get']",
    "Check for a miss with `has()`, then read with `get()!`.",
  ),

  "prefer-times": restrict(
    "CallExpression[callee.object.name='Array'][callee.property.name='from'] > ObjectExpression:first-child > Property[key.name='length']",
    "Use `times` from `lodash-es`.",
  ),

  "return-hook": restrict(
    `:matches(ReturnStatement > ${HOOK_CALL}, ReturnStatement > :matches(BinaryExpression, ConditionalExpression, LogicalExpression, MemberExpression, UnaryExpression) > ${HOOK_CALL}, ArrowFunctionExpression > ${HOOK_CALL}.body)`,
    "Assign the hook's result to a named `const` first, then return that.",
  ),

  "type-from-function": restrict(
    "TSTypeReference[typeName.name=/^(Parameters|ReturnType)$/] > TSTypeParameterInstantiation > TSTypeQuery:not([exprName.name=/^set(Interval|Timeout)$/])",
    "Declare the type and have the function and its callers both name it.",
  ),

  "return-type": {
    create(context) {
      return {
        ":function[returnType]"(node) {
          if (node.returnType.typeAnnotation.type === "TSTypePredicate") return;

          const name = (node.id ?? node.parent.id ?? node.parent.key)?.name;
          const body = context.sourceCode.getTokens(node.body);

          // TypeScript can't infer the return type of a recursive function
          if (body.some((token) => token.value === name)) return;

          context.report({
            node: node.returnType,
            message:
              "Remove the return type and put `satisfies Type` on the returned expression.",
          });
        },
      };
    },
  },

  "single-line-doc-comment": {
    create(context) {
      return {
        Program() {
          for (const comment of context.sourceCode.getAllComments()) {
            if (comment.type !== "Block") continue;
            if (!comment.value.startsWith("*")) continue;
            if (comment.loc.start.line !== comment.loc.end.line) continue;

            context.report({
              loc: comment.loc,
              message: "Single-line comments use `//`.",
            });
          }
        },
      };
    },
  },

  "string-union": {
    create(context) {
      return {
        TSUnionType(node) {
          if (TYPE_CONTEXTS.has(node.parent.type)) return;
          if (node.types.filter(isStringLiteralType).length < 2) return;

          context.report({
            node,
            message: "Use an `enum` instead of a union of string literals.",
          });
        },
      };
    },
  },

  "switch-case-braces": {
    create(context) {
      return {
        SwitchStatement(node) {
          const bodies = node.cases.filter(
            (branch) => branch.consequent.length > 0,
          );
          const bare = bodies.filter(
            (branch) => branch.consequent[0].type !== "BlockStatement",
          );

          if (bare.length === bodies.length) return;

          for (const branch of bare) {
            context.report({
              node: branch,
              message:
                "Another `case` in this `switch` has braces, so this one needs them too.",
            });
          }
        },
      };
    },
  },
};
