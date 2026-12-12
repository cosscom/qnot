<script setup lang="ts">
// Part of qnot (https://github.com/cosscom/qnot). MIT licensed. Nuxt UI kit for @qnot/vue.
import { defaultCall, fieldLabel, functionOf, functionOptions, type Fields, type FnCall, type Operand } from '@qnot/core';
import { computed } from 'vue';
import QnOperandEditor from './QnOperandEditor.vue';

/** Pick the function, then each argument (a literal, a field, or a nested call). */
const props = defineProps<{
  call: FnCall;
  fields: Fields;
  /** Only offer functions returning this kind. */
  kind?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{ change: [call: FnCall] }>();

const fns = computed(() => functionOptions(props.fields, props.kind).map((o) => ({ label: o.label, value: o.value })));
const args = computed(() => Object.entries(functionOf(props.fields, props.call)?.args ?? {}));

const setFn = (fn: unknown) => emit('change', defaultCall(props.fields, String(fn)));
const setArg = (name: string, operand: Operand) => emit('change', { ...props.call, args: { ...props.call.args, [name]: operand } });
</script>

<template>
  <span class="inline-flex flex-wrap items-center gap-1 rounded-md bg-elevated/60 p-0.5">
    <USelect :model-value="call.fn" :items="fns" :disabled="disabled" size="sm" variant="soft" class="w-36" @update:model-value="setFn" />
    <template v-if="args.length">
      <span class="text-muted">(</span>
      <template v-for="([name, argDef], i) in args" :key="name">
        <span v-if="i > 0" class="text-muted">,</span>
        <QnOperandEditor
          :operand="call.args[name] ?? { value: null }"
          :def="argDef"
          :fields="fields"
          :label="fieldLabel(name, argDef)"
          :disabled="disabled"
          @change="(o) => setArg(name, o)"
        />
      </template>
      <span class="text-muted">)</span>
    </template>
  </span>
</template>
