<script lang="ts">
// Part of qnot (https://github.com/cosscom/qnot). MIT licensed. Nuxt UI kit for @qnot/vue.
import { DEFAULT_LABELS, type Labels } from '@qnot/core';
import { inject, type InjectionKey } from 'vue';

export interface QnUI {
  labels: Labels;
  showNot: boolean;
  showLock: boolean;
}

const QN_UI: InjectionKey<QnUI> = Symbol('qnot-nuxt-ui');

/** Labels and toggles shared by every kit component under a `QnQueryBuilder`. */
export function useQnUI(): QnUI {
  return inject(QN_UI, { labels: DEFAULT_LABELS, showNot: true, showLock: false });
}

export { QN_UI };
</script>

<script setup lang="ts">
import type { Fields, Format, QueryStore, StoreSettings } from '@qnot/core';
import { provideQueryStore, useQueryStore } from '@qnot/vue';
import { onScopeDispose, provide, toRaw, watch } from 'vue';
import QnGroup from './QnGroup.vue';

/**
 * Pass a `store`, or `fields` (+ `initial` / `v-model`, `format`, `settings`) and one is created.
 * Emits `update:modelValue` and `change` with the query in `format`'s shape.
 */
const props = withDefaults(
  defineProps<{
    store?: QueryStore<any, any>;
    fields?: Fields;
    initial?: unknown;
    modelValue?: unknown;
    format?: Format<any>;
    settings?: StoreSettings;
    labels?: Partial<Labels>;
    /** Show the NOT toggle on groups. */
    showNot?: boolean;
    /** Show lock toggles on rules and groups. */
    showLock?: boolean;
  }>(),
  { showNot: true, showLock: false, modelValue: undefined, initial: undefined },
);

const emit = defineEmits<{
  'update:modelValue': [value: unknown];
  change: [value: unknown];
}>();

const onChange = (v: unknown) => {
  emit('update:modelValue', v);
  emit('change', v);
};

let store: QueryStore<any, any>;
if (props.store) {
  const s = (store = props.store);
  onScopeDispose(s.subscribe(() => onChange(s.getValue())));
  watch(
    () => props.modelValue,
    (v) => {
      if (v !== undefined) s.setValue(toRaw(v));
    },
    { flush: 'sync', immediate: true },
  );
} else {
  if (!props.fields) throw new Error('qnot: <QnQueryBuilder> needs a `store` or `fields`');
  // Props may arrive as reactive proxies; the store needs the plain schema and values.
  store = useQueryStore<Fields, unknown>({
    fields: toRaw(props.fields),
    initial: toRaw(props.initial),
    format: toRaw(props.format) as Format<unknown> | undefined,
    value: () => toRaw(props.modelValue),
    onChange,
    ...(props.settings && { settings: toRaw(props.settings) }),
  } as never);
}

provideQueryStore(store);
provide(QN_UI, {
  labels: { ...DEFAULT_LABELS, ...props.labels },
  showNot: props.showNot,
  showLock: props.showLock,
});

const rootId = store.rootId;
</script>

<template>
  <div class="qn text-sm">
    <QnGroup :id="rootId" />
  </div>
</template>
