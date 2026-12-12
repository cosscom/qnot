# qnot + Nuxt UI

A query builder kit made of [Nuxt UI](https://ui.nuxt.com) v4 components, built on the composables
of [`@qnot/vue`](../../packages/vue). This folder is a runnable Vite + Vue 3.5 app. The kit itself is
in [`src/components/qnot/`](src/components/qnot).

The kit is source you copy into your app, not an npm package. Nuxt UI auto-imports its `U*`
components only into your app's own SFCs (through `@nuxt/ui/vite` or the Nuxt module), so the kit
has to compile as part of your app.

## Run the example

This folder is outside the repository's pnpm workspace and uses the published `@qnot/core` and
`@qnot/vue` (0.1.0).

```bash
cd examples/nuxt-ui
npm install            # or: pnpm install --ignore-workspace
npm run dev
```

`npm run build` builds the app and then type-checks it with `vue-tsc`. The type-check runs after
the build because the Nuxt UI plugin generates `components.d.ts` and `auto-imports.d.ts`, which
type the `U*` components. Both files are git-ignored.

## Use the kit in your app

1. Set up Nuxt UI: [Vue](https://ui.nuxt.com/docs/getting-started/installation/vue) or
   [Nuxt](https://ui.nuxt.com/docs/getting-started/installation/nuxt).
2. Add qnot: `pnpm add @qnot/core @qnot/vue`.
3. Copy `src/components/qnot/` into your components folder (`src/components/qnot/` in Vue,
   `app/components/qnot/` in Nuxt).
4. Use the builder:

```vue
<script setup lang="ts">
import { defineFields, f } from '@qnot/core';
import { ref } from 'vue';
import QnQueryBuilder from './components/qnot/QnQueryBuilder.vue';

const fields = defineFields({ name: f.text(), age: f.number({ min: 0 }), plan: f.enum(['free', 'pro']) });
const query = ref();
</script>

<template>
  <QnQueryBuilder v-model="query" :fields="fields" show-lock />
</template>
```

`QnQueryBuilder` takes `store`, or `fields` plus `initial` / `v-model` / `format` / `settings`,
and also `labels`, `show-not` and `show-lock`. It emits `update:modelValue` and `change`.

The kit uses Lucide icons (`i-lucide-*`). This example bundles them from `@iconify-json/lucide`
(`ui({ icon: { clientBundle: { scan: true } } })` in `vite.config.ts`). Without that, Nuxt UI
fetches icons from the Iconify API.

## Files

| File | |
|---|---|
| `QnQueryBuilder.vue` | Store setup (`useQueryStore` / `provideQueryStore`), `v-model`, labels and toggles |
| `QnNode.vue` | Group or rule, by id |
| `QnGroup.vue` | Combinator, NOT, add rule / group / list condition, the array match editor, lock / duplicate / remove, the empty-group warning |
| `QnRule.vue` | Drag handle, LHS function toggle, grouped field picker, operator, value source, errors, lock / duplicate / remove |
| `QnValueEditor.vue` | Every value editor, including async search |
| `QnFunctionEditor.vue`, `QnOperandEditor.vue` | Function calls and their arguments, recursively |

The demo page (`src/pages/index.vue`, schema in `src/fields.ts`) uses every editor type: text,
textarea, number, slider, boolean, select, tree select, multiselect, async search with custom values,
date, time, datetime, struct fields, an array field and the built-in functions.
