<script setup lang="ts">
import { encode, type QueryOf } from '@qnot/core';
import { sqlFormat } from '@qnot/core/formats/sql';
import { computed, ref } from 'vue';
import QnQueryBuilder from '../components/qnot/QnQueryBuilder.vue';
import { fields } from '../fields';

const query = ref<QueryOf<typeof fields>>({
  kind: 'group',
  combinator: 'and',
  children: [
    { kind: 'rule', field: 'plan', operator: 'in', value: ['pro', 'enterprise'] },
    { kind: 'rule', field: 'age', operator: 'between', value: [18, 65] },
    {
      kind: 'group',
      combinator: 'or',
      children: [
        { kind: 'rule', field: 'city', operator: 'eq', value: 'Berlin' },
        { kind: 'rule', field: 'tags', operator: 'hasAny', value: ['vip'] },
      ],
    },
    {
      kind: 'group',
      combinator: 'and',
      of: { field: 'orders', match: { count: 'gte', value: 2 } },
      children: [{ kind: 'rule', field: 'total', operator: 'gt', value: 100 }],
    },
  ],
});

const sql = sqlFormat({ dialect: 'postgres' });

const compiled = computed(() => {
  try {
    return encode(sql, query.value, fields);
  } catch (e) {
    return `-- ${(e as Error).message}`;
  }
});
</script>

<template>
  <UContainer class="flex flex-col gap-6 py-10">
    <header class="flex items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold text-highlighted">qnot + Nuxt UI</h1>
        <p class="text-muted">A query builder kit written with Nuxt UI components, on top of <code>@qnot/vue</code>.</p>
      </div>
      <UColorModeButton />
    </header>

    <QnQueryBuilder v-model="query" :fields="fields" show-lock />

    <UCard :ui="{ body: 'p-0 sm:p-0' }">
      <template #header>
        <span class="font-medium">SQL</span>
      </template>
      <pre class="whitespace-pre-wrap break-words p-4 text-xs">{{ compiled }}</pre>
    </UCard>
    <UCard :ui="{ body: 'p-0 sm:p-0' }">
      <template #header>
        <span class="font-medium">Query</span>
      </template>
      <pre class="max-h-96 overflow-auto p-4 text-xs">{{ JSON.stringify(query, null, 2) }}</pre>
    </UCard>
  </UContainer>
</template>
