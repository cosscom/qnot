<script setup lang="ts">
// Part of qnot (https://github.com/cosscom/qnot). MIT licensed. Nuxt UI kit for @qnot/vue.
import { countOptions, fieldLabel, type NodeId, type Quantifier } from '@qnot/core';
import { useDragHandle, useDropTarget, useGroup, useGroupDropZone, useStore } from '@qnot/vue';
import { computed } from 'vue';
import QnNode from './QnNode.vue';
import { useQnUI } from './QnQueryBuilder.vue';

const props = defineProps<{ id: NodeId }>();

const store = useStore();
const { labels, showNot, showLock } = useQnUI();
const g = useGroup(props.id);
const { isDragging, handleProps } = useDragHandle(props.id);
const { position, dropProps } = useDropTarget(props.id);
const { isOver, zoneProps } = useGroupDropZone(props.id);

const group = g.group;
const can = g.can;
const isRoot = g.isRoot;

const arrayLabel = computed(() => {
  const of = group.value.of;
  if (!of) return '';
  const scope = isRoot.value ? store.fields : store.fieldsFor(props.id);
  return fieldLabel(of.field, scope[of.field]);
});

const arrayItems = computed(() => g.arrayFields.value.map((o) => ({ label: o.label, onSelect: () => void g.addArrayGroup(o.value) })));

const emptyWarning = computed(() => g.issues.value.find((i) => i.code === 'emptyGroup')?.message);

// "some / all / none / at least N of Orders where …" for array groups.
const matchModes = computed(() => [
  { label: labels.some, value: 'some' },
  { label: labels.all, value: 'all' },
  { label: labels.none, value: 'none' },
  { label: labels.count, value: 'count' },
]);
const countOps = computed(() => countOptions(labels).map((o) => ({ label: o.label, value: o.value as string })));
const match = computed(() => group.value.of?.match);
const matchMode = computed(() => (typeof match.value === 'object' ? 'count' : (match.value ?? 'some')));

function setMatchMode(mode: string) {
  g.setMatch(mode === 'count' ? { count: 'gte', value: 1 } : (mode as 'some' | 'all' | 'none'));
}
function setCountOp(op: string) {
  const m = match.value;
  if (typeof m === 'object' && m.count !== 'between') g.setMatch({ count: op, value: m.value } as Quantifier);
}
function setCountValue(value: number | null) {
  const m = match.value;
  if (typeof m === 'object' && m.count !== 'between') g.setMatch({ count: m.count, value: value ?? 0 });
}
</script>

<template>
  <div
    :class="[
      'relative flex flex-col gap-2 rounded-lg border p-2',
      isRoot ? 'border-default bg-default' : 'border-accented bg-elevated/40',
      group.of && 'border-dashed',
      g.locked.value && 'opacity-70',
      isDragging && 'opacity-40',
      position === 'before' && 'before:absolute before:inset-x-0 before:-top-1.5 before:h-0.5 before:rounded-full before:bg-primary',
      position === 'after' && 'after:absolute after:inset-x-0 after:-bottom-1.5 after:h-0.5 after:rounded-full after:bg-primary',
    ]"
    v-bind="isRoot ? {} : dropProps"
  >
    <div class="flex flex-wrap items-center gap-1.5">
      <span
        v-if="!isRoot"
        class="flex cursor-grab items-center text-dimmed hover:text-default active:cursor-grabbing"
        :aria-label="labels.drag"
        :title="labels.drag"
        v-bind="handleProps"
      >
        <UIcon name="i-lucide-grip-vertical" class="size-4" />
      </span>

      <span v-if="group.of" class="flex flex-wrap items-center gap-1.5">
        <USelect
          :model-value="matchMode"
          :items="matchModes"
          :disabled="!can.editGroup"
          size="sm"
          class="w-24"
          @update:model-value="setMatchMode"
        />
        <template v-if="typeof match === 'object' && match.count !== 'between'">
          <USelect
            :model-value="match.count"
            :items="countOps"
            :disabled="!can.editGroup"
            size="sm"
            class="w-28"
            @update:model-value="setCountOp"
          />
          <UInputNumber
            :model-value="match.value"
            :min="0"
            :disabled="!can.editGroup"
            size="sm"
            class="w-24"
            @update:model-value="setCountValue"
          />
        </template>
        <span class="text-muted">
          {{ labels.matchOf }} <strong class="text-highlighted">{{ arrayLabel }}</strong> {{ labels.matchWhere }}
        </span>
      </span>

      <UButton
        v-if="showNot"
        :label="labels.not"
        size="sm"
        :color="group.not ? 'error' : 'neutral'"
        :variant="group.not ? 'solid' : 'outline'"
        :aria-pressed="!!group.not"
        :disabled="!can.editGroup"
        @click="g.setNot(!group.not)"
      />

      <UFieldGroup size="sm">
        <UButton
          :label="labels.and"
          :color="group.combinator === 'and' ? 'primary' : 'neutral'"
          :variant="group.combinator === 'and' ? 'solid' : 'outline'"
          :aria-pressed="group.combinator === 'and'"
          :disabled="!can.editGroup"
          @click="g.setCombinator('and')"
        />
        <UButton
          :label="labels.or"
          :color="group.combinator === 'or' ? 'primary' : 'neutral'"
          :variant="group.combinator === 'or' ? 'solid' : 'outline'"
          :aria-pressed="group.combinator === 'or'"
          :disabled="!can.editGroup"
          @click="g.setCombinator('or')"
        />
      </UFieldGroup>

      <UButton :label="labels.addRule" size="sm" color="neutral" variant="soft" :disabled="!can.addRule" @click="g.addRule()" />
      <UButton :label="labels.addGroup" size="sm" color="neutral" variant="soft" :disabled="!can.addGroup" @click="g.addGroup()" />
      <UDropdownMenu v-if="arrayItems.length" :items="arrayItems" :disabled="!can.addGroup">
        <UButton :label="labels.addArrayGroup" size="sm" color="neutral" variant="soft" trailing-icon="i-lucide-chevron-down" :disabled="!can.addGroup" />
      </UDropdownMenu>

      <span class="ms-auto flex items-center gap-0.5">
        <UTooltip v-if="showLock" :text="group.locked ? labels.unlock : labels.lock">
          <UButton
            :icon="group.locked ? 'i-lucide-lock' : 'i-lucide-lock-open'"
            size="sm"
            color="neutral"
            :variant="group.locked ? 'soft' : 'ghost'"
            :aria-label="group.locked ? labels.unlock : labels.lock"
            :aria-pressed="!!group.locked"
            :disabled="!can.lock"
            @click="g.setLocked(!group.locked)"
          />
        </UTooltip>
        <template v-if="!isRoot">
          <UTooltip :text="labels.clone">
            <UButton icon="i-lucide-copy" size="sm" color="neutral" variant="ghost" :aria-label="labels.clone" :disabled="!can.clone" @click="g.clone()" />
          </UTooltip>
          <UTooltip :text="labels.remove">
            <UButton icon="i-lucide-x" size="sm" color="neutral" variant="ghost" :aria-label="labels.remove" :disabled="!can.remove" @click="g.remove()" />
          </UTooltip>
        </template>
      </span>
    </div>

    <div
      :class="['flex min-h-8 flex-col gap-2 rounded-md ps-3', isOver && 'outline-2 outline-dashed outline-primary']"
      v-bind="zoneProps"
    >
      <QnNode v-for="child in group.children" :id="child" :key="child" />
      <p v-if="!group.children.length && emptyWarning" class="flex items-center gap-1.5 py-1 text-xs text-warning">
        <UIcon name="i-lucide-triangle-alert" class="size-3.5" />
        {{ emptyWarning }}
      </p>
    </div>
  </div>
</template>
