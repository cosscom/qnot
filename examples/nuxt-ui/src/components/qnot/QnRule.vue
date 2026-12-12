<script setup lang="ts">
// Part of qnot (https://github.com/cosscom/qnot). MIT licensed. Nuxt UI kit for @qnot/vue.
import { defaultCall, functionOptions, isFnCall, type FieldOption, type FnCall, type NodeId } from '@qnot/core';
import { useDragHandle, useDropTarget, useRule, useSettings } from '@qnot/vue';
import { computed } from 'vue';
import QnFunctionEditor from './QnFunctionEditor.vue';
import { useQnUI } from './QnQueryBuilder.vue';
import QnValueEditor from './QnValueEditor.vue';

const props = defineProps<{ id: NodeId }>();

const { labels, showLock } = useQnUI();
const r = useRule(props.id);
const { isDragging, handleProps } = useDragHandle(props.id);
const { position, dropProps } = useDropTarget(props.id);
const settings = useSettings();

const rule = r.rule;
const can = r.can;

const lhsFunctions = computed(() => (settings.value.allowFunctions !== false ? functionOptions(r.fields.value) : []));
const fieldIsFn = computed(() => isFnCall(rule.value.field));

type FieldItem = { label: string; value?: string; type?: 'label'; description?: string };

/** Field picker items: plain fields first, then each struct's fields under a label row. */
function groupedItems(options: readonly FieldOption[]): FieldItem[][] {
  const groups = new Map<string | undefined, FieldOption[]>();
  for (const o of options) groups.set(o.group, [...(groups.get(o.group) ?? []), o]);
  return [...groups].map(([group, opts]) => [
    ...(group === undefined ? [] : [{ type: 'label' as const, label: group }]),
    ...opts.map((o) => ({ label: o.label, value: o.value, description: o.description })),
  ]);
}
const fieldItems = computed(() => groupedItems(r.fieldOptions.value));
const operatorItems = computed(() => r.operators.value.map((o) => ({ label: o.label, value: o.value })));
const refItems = computed(() => r.refOptions.value.map((o) => ({ label: o.label, value: o.value })));

const sources = computed(() => [
  { value: 'value', label: labels.compareValue },
  ...(r.refOptions.value.length ? [{ value: 'field', label: labels.compareField }] : []),
  ...(r.functionOptions.value.length ? [{ value: 'function', label: labels.compareFunction }] : []),
]);

const errors = computed(() => r.issues.value.filter((i) => i.severity === 'error'));
const invalid = computed(() => errors.value.length > 0);

function toggleLhs() {
  if (fieldIsFn.value) r.setField(r.fieldOptions.value[0]!.value);
  else r.setField(defaultCall(r.fields.value, lhsFunctions.value[0]!.value));
}

function setSource(v: string) {
  const fields = r.fields.value;
  if (v === 'field') r.setRef(r.refOptions.value[0]!.value);
  else if (v === 'function') r.setCall(defaultCall(fields, r.functionOptions.value[0]!.value));
  else r.setRef(null);
}

const setField = (v: unknown) => r.setField(String(v));
const setFieldCall = (c: FnCall) => r.setField(c);
</script>

<template>
  <div
    :class="[
      'relative flex flex-wrap items-center gap-1.5 rounded-md border bg-default p-1.5',
      invalid ? 'border-error/60' : 'border-default',
      r.locked.value && 'opacity-70',
      isDragging && 'opacity-40',
      position === 'before' && 'before:absolute before:inset-x-0 before:-top-1.5 before:h-0.5 before:rounded-full before:bg-primary',
      position === 'after' && 'after:absolute after:inset-x-0 after:-bottom-1.5 after:h-0.5 after:rounded-full after:bg-primary',
    ]"
    v-bind="dropProps"
  >
    <span
      class="flex cursor-grab items-center text-dimmed hover:text-default active:cursor-grabbing"
      :aria-label="labels.drag"
      :title="labels.drag"
      v-bind="handleProps"
    >
      <UIcon name="i-lucide-grip-vertical" class="size-4" />
    </span>

    <UTooltip v-if="lhsFunctions.length" :text="fieldIsFn ? labels.useField : labels.useFunction">
      <UButton
        icon="i-lucide-square-function"
        size="sm"
        :color="fieldIsFn ? 'primary' : 'neutral'"
        :variant="fieldIsFn ? 'soft' : 'ghost'"
        :aria-label="fieldIsFn ? labels.useField : labels.useFunction"
        :aria-pressed="fieldIsFn"
        :disabled="!can.editField"
        @click="toggleLhs"
      />
    </UTooltip>

    <QnFunctionEditor
      v-if="fieldIsFn"
      :call="rule.field as FnCall"
      :fields="r.fields.value"
      :disabled="!can.editField"
      @change="setFieldCall"
    />
    <USelectMenu
      v-else
      :model-value="rule.field as string"
      :items="fieldItems"
      value-key="value"
      :disabled="!can.editField"
      size="sm"
      class="w-44"
      @update:model-value="setField"
    />

    <USelect
      :model-value="rule.operator"
      :items="operatorItems"
      :disabled="!can.editOperator"
      size="sm"
      class="w-36"
      @update:model-value="r.setOperator"
    />

    <USelect
      v-if="sources.length > 1"
      :model-value="r.source.value"
      :items="sources"
      :aria-label="labels.compareWith"
      :disabled="!can.editValue"
      size="sm"
      class="w-44"
      @update:model-value="setSource"
    />

    <USelect
      v-if="rule.ref !== undefined"
      :model-value="rule.ref"
      :items="refItems"
      :disabled="!can.editValue"
      size="sm"
      class="w-44"
      @update:model-value="r.setRef"
    />
    <QnFunctionEditor
      v-else-if="rule.call !== undefined"
      :call="rule.call"
      :fields="r.fields.value"
      :kind="r.def.value?.kind"
      :disabled="!can.editValue"
      @change="r.setCall"
    />
    <QnValueEditor
      v-else
      :editor="r.editor.value"
      :def="r.def.value"
      :value="rule.value"
      :invalid="invalid"
      :disabled="!can.editValue"
      @change="r.setValue"
    />

    <UTooltip v-if="invalid" :text="errors.map((i) => i.message).join('\n')">
      <UIcon name="i-lucide-circle-alert" class="size-4 text-error" :aria-label="errors.map((i) => i.message).join('. ')" />
    </UTooltip>

    <span class="ms-auto flex items-center gap-0.5">
      <UTooltip v-if="showLock" :text="rule.locked ? labels.unlock : labels.lock">
        <UButton
          :icon="rule.locked ? 'i-lucide-lock' : 'i-lucide-lock-open'"
          size="sm"
          color="neutral"
          :variant="rule.locked ? 'soft' : 'ghost'"
          :aria-label="rule.locked ? labels.unlock : labels.lock"
          :aria-pressed="!!rule.locked"
          :disabled="!can.lock"
          @click="r.setLocked(!rule.locked)"
        />
      </UTooltip>
      <UTooltip :text="labels.clone">
        <UButton icon="i-lucide-copy" size="sm" color="neutral" variant="ghost" :aria-label="labels.clone" :disabled="!can.clone" @click="r.clone()" />
      </UTooltip>
      <UTooltip :text="labels.remove">
        <UButton icon="i-lucide-x" size="sm" color="neutral" variant="ghost" :aria-label="labels.remove" :disabled="!can.remove" @click="r.remove()" />
      </UTooltip>
    </span>
  </div>
</template>
