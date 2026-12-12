<script setup lang="ts">
// Part of qnot (https://github.com/cosscom/qnot). MIT licensed. Nuxt UI kit for @qnot/vue.
import { defaultCall, editorFor, functionOptions, isFnCall, refOptions, type AnyFieldDef, type Fields, type Operand } from '@qnot/core';
import { computed } from 'vue';
import QnFunctionEditor from './QnFunctionEditor.vue';
import QnValueEditor from './QnValueEditor.vue';

/** One function argument: a literal, another field, or a nested function call. */
const props = defineProps<{
  operand: Operand;
  def: AnyFieldDef;
  fields: Fields;
  label: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{ change: [operand: Operand] }>();

const refs = computed(() => refOptions(props.fields, '', props.def.kind).map((o) => ({ label: o.label, value: o.value as string })));
const nested = computed(() => functionOptions(props.fields, props.def.kind));
const sources = computed(() => [
  { value: 'value', label: props.label },
  ...(refs.value.length ? [{ value: 'field', label: `${props.label}: field` }] : []),
  ...(nested.value.length ? [{ value: 'function', label: `${props.label}: ƒ` }] : []),
]);

const source = computed(() => (isFnCall(props.operand) ? 'function' : 'ref' in props.operand ? 'field' : 'value'));
const call = computed(() => (isFnCall(props.operand) ? props.operand : undefined));
const ref = computed(() => (!isFnCall(props.operand) && 'ref' in props.operand ? props.operand.ref : undefined));
const value = computed(() => (!isFnCall(props.operand) && 'value' in props.operand ? props.operand.value : null));
const editor = computed(() => editorFor(props.def, 'eq', props.fields));

function setSource(v: unknown) {
  if (v === 'field') emit('change', { ref: refs.value[0]!.value });
  else if (v === 'function') emit('change', defaultCall(props.fields, nested.value[0]!.value));
  else emit('change', { value: props.def.defaultValue ?? null });
}
</script>

<template>
  <span class="inline-flex flex-wrap items-center gap-1" :title="label">
    <USelect
      v-if="refs.length || nested.length"
      :model-value="source"
      :items="sources"
      :disabled="disabled"
      size="sm"
      variant="ghost"
      class="w-32"
      @update:model-value="setSource"
    />
    <QnFunctionEditor v-if="call" :call="call" :fields="fields" :kind="def.kind" :disabled="disabled" @change="(c) => emit('change', c)" />
    <USelect
      v-else-if="ref !== undefined"
      :model-value="ref"
      :items="refs"
      :disabled="disabled"
      size="sm"
      class="w-40"
      @update:model-value="(r: unknown) => emit('change', { ref: String(r) })"
    />
    <QnValueEditor v-else :editor="editor" :def="def" :value="value" :disabled="disabled" @change="(v) => emit('change', { value: v })" />
  </span>
</template>
