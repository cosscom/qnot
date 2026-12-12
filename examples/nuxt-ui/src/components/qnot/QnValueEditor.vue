<script setup lang="ts">
// Part of qnot (https://github.com/cosscom/qnot). MIT licensed. Nuxt UI kit for @qnot/vue.
import { formatInput, parseInput, parseList, type AnyFieldDef, type EditorSpec } from '@qnot/core';
import { computed, onMounted, onScopeDispose, ref, shallowRef, watch } from 'vue';
import { useQnUI } from './QnQueryBuilder.vue';

defineOptions({ name: 'QnValueEditor' });

const props = defineProps<{
  editor: EditorSpec;
  def: AnyFieldDef | undefined;
  value: unknown;
  invalid?: boolean;
  disabled?: boolean;
}>();

const emit = defineEmits<{ change: [value: unknown] }>();
const change = (v: unknown) => emit('change', v);

const { labels } = useQnUI();

/** The same editor with a single input, for each side of `between`. */
const single = computed<EditorSpec>(() => ({ ...props.editor, arity: 'one' }));
const pair = computed(() => (Array.isArray(props.value) ? props.value : [null, null]));
const values = computed(() => (Array.isArray(props.value) ? props.value : []));

const color = computed(() => (props.invalid ? 'error' : undefined));
const highlight = computed(() => props.invalid || undefined);

// Options, indented by tree depth.
type Item = { label: string; value: unknown; disabled?: boolean };
const indent = (depth: number) => '  '.repeat(depth);
const optionItems = computed<Item[]>(() => (props.editor.options ?? []).map((o) => ({ label: indent(o.depth) + o.label, value: o.value, ...(o.disabled && { disabled: true }) })));

// boolean: Yes / No / empty. Reka's Select reserves '' for "no value", so empty gets its own key.
const EMPTY = '__qn_empty__';
const booleanItems = computed(() => [
  { label: labels.empty, value: EMPTY },
  { label: labels.yes, value: true },
  { label: labels.no, value: false },
]);
const booleanValue = computed(() => (typeof props.value === 'boolean' ? props.value : EMPTY));
const setBoolean = (v: unknown) => change(v === EMPTY ? null : v === true);

const setNumber = (v: unknown) => change(typeof v === 'number' && !Number.isNaN(v) ? v : null);
const setSlider = (v: unknown) => change(Array.isArray(v) ? v[0] : v);
const setText = (v: unknown) => change(String(v ?? ''));
const setParsed = (v: unknown) => change(parseInput(props.def, String(v ?? '')));

const tags = computed(() => values.value.map(formatInput));
const setTags = (v: unknown) => change(parseList(props.def, (v as string[]).join(',')));

// --- async search ----------------------------------------------------------------------------
// Options come from `def.search(term, signal)`: debounced 150 ms, the previous request aborted.
const searchTerm = ref('');
const found = shallowRef<readonly Item[]>([]);
const loading = ref(false);
/** Labels of every option seen, so chosen values keep their label after the results change. */
const known = new Map<unknown, Item>();

let ctrl: AbortController | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
function runSearch(term: string) {
  const search = props.editor.async && props.editor.arity !== 'two' ? props.def?.search : undefined;
  if (!search) return;
  clearTimeout(timer);
  ctrl?.abort();
  const c = (ctrl = new AbortController());
  loading.value = true;
  timer = setTimeout(() => {
    search(term, c.signal).then(
      (opts) => {
        if (c.signal.aborted) return;
        found.value = opts.map((o) => ({ label: o.label, value: o.value, ...(o.disabled && { disabled: true }) }));
        for (const o of found.value) known.set(o.value, o);
        loading.value = false;
      },
      () => {
        if (!c.signal.aborted) loading.value = false;
      },
    );
  }, 150);
}
watch(searchTerm, runSearch);
// First results load in the browser only, so server rendering (Nuxt) never starts a request.
onMounted(() => runSearch(searchTerm.value));
onScopeDispose(() => {
  clearTimeout(timer);
  ctrl?.abort();
});

/** Search results plus the chosen values, so the trigger can always show their labels. */
const asyncItems = computed<Item[]>(() => {
  const chosen = props.editor.arity === 'many' ? values.value : props.value == null ? [] : [props.value];
  const extra = chosen
    .filter((v) => !found.value.some((o) => o.value === v))
    .map((v) => known.get(v) ?? { label: formatInput(v), value: v });
  return [...extra, ...found.value];
});
const createItem = computed(() => (props.def?.allowCustom ? true : false));
function onCreate(item: string) {
  const v = parseInput({ ...props.def!, options: undefined } as AnyFieldDef, item);
  if (v === null || v === '') return;
  known.set(v, { label: item, value: v });
  change(props.editor.arity === 'many' ? [...values.value, v] : v);
}
</script>

<template>
  <template v-if="editor.arity === 'none'" />

  <span v-else-if="editor.arity === 'two'" class="flex flex-wrap items-center gap-1.5">
    <QnValueEditor :editor="single" :def="def" :value="pair[0]" :invalid="invalid" :disabled="disabled" @change="(v) => change([v, pair[1]])" />
    <span class="text-muted">{{ labels.rangeSeparator }}</span>
    <QnValueEditor :editor="single" :def="def" :value="pair[1]" :invalid="invalid" :disabled="disabled" @change="(v) => change([pair[0], v])" />
  </span>

  <!-- async search: single or many -->
  <USelectMenu
    v-else-if="editor.async"
    v-model:search-term="searchTerm"
    :model-value="(editor.arity === 'many' ? values : value) as any"
    :items="asyncItems"
    value-key="value"
    :multiple="editor.arity === 'many'"
    ignore-filter
    :loading="loading"
    :create-item="createItem"
    :placeholder="def?.placeholder"
    :disabled="disabled"
    :color="color"
    :highlight="highlight"
    size="sm"
    class="min-w-44"
    @update:model-value="change"
    @create="onCreate"
  />

  <template v-else-if="editor.arity === 'many'">
    <USelectMenu
      v-if="editor.type === 'multiselect'"
      :model-value="values as any"
      :items="optionItems"
      value-key="value"
      multiple
      :disabled="disabled"
      :color="color"
      :highlight="highlight"
      size="sm"
      class="min-w-44"
      @update:model-value="change"
    />
    <UInputTags
      v-else
      :model-value="tags"
      :placeholder="def?.placeholder"
      :disabled="disabled"
      :color="color"
      :highlight="highlight"
      size="sm"
      class="min-w-44"
      @update:model-value="setTags"
    />
  </template>

  <USelect
    v-else-if="editor.type === 'boolean'"
    :model-value="booleanValue"
    :items="booleanItems"
    :disabled="disabled"
    :color="color"
    :highlight="highlight"
    size="sm"
    class="w-24"
    @update:model-value="setBoolean"
  />
  <USelectMenu
    v-else-if="editor.type === 'select'"
    :model-value="value as any"
    :items="optionItems"
    value-key="value"
    :placeholder="def?.placeholder ?? labels.empty"
    :disabled="disabled"
    :color="color"
    :highlight="highlight"
    size="sm"
    class="min-w-40"
    @update:model-value="change"
  />
  <UInputNumber
    v-else-if="editor.type === 'number'"
    :model-value="typeof value === 'number' ? value : null"
    :min="def?.min"
    :max="def?.max"
    :step="def?.step"
    :placeholder="def?.placeholder"
    :disabled="disabled"
    :color="color"
    :highlight="highlight"
    size="sm"
    class="w-32"
    @update:model-value="setNumber"
  />
  <span v-else-if="editor.type === 'slider'" class="flex min-w-48 items-center gap-2">
    <USlider
      :model-value="typeof value === 'number' ? value : (def?.min ?? 0)"
      :min="def?.min ?? 0"
      :max="def?.max ?? 100"
      :step="def?.step ?? 1"
      :disabled="disabled"
      :color="invalid ? 'error' : 'primary'"
      size="sm"
      class="w-36"
      @update:model-value="setSlider"
    />
    <output class="w-8 text-end tabular-nums text-muted">{{ formatInput(value) }}</output>
  </span>
  <UInput
    v-else-if="editor.type === 'date' || editor.type === 'time'"
    :type="editor.type"
    :model-value="formatInput(value)"
    :disabled="disabled"
    :color="color"
    :highlight="highlight"
    size="sm"
    @update:model-value="setParsed"
  />
  <UInput
    v-else-if="editor.type === 'datetime'"
    type="datetime-local"
    :model-value="formatInput(value).slice(0, 16)"
    :disabled="disabled"
    :color="color"
    :highlight="highlight"
    size="sm"
    @update:model-value="setParsed"
  />
  <UTextarea
    v-else-if="editor.type === 'textarea'"
    :model-value="formatInput(value)"
    :rows="2"
    autoresize
    :placeholder="def?.placeholder"
    :disabled="disabled"
    :color="color"
    :highlight="highlight"
    size="sm"
    class="min-w-56"
    @update:model-value="setText"
  />
  <UInput
    v-else
    :model-value="formatInput(value)"
    :placeholder="def?.placeholder"
    :disabled="disabled"
    :color="color"
    :highlight="highlight"
    size="sm"
    class="w-44"
    @update:model-value="setText"
  />
</template>
