<script setup lang="ts">
// Part of qnot (https://github.com/cosscom/qnot). MIT licensed. Nuxt UI kit for @qnot/vue.
import type { NodeId } from '@qnot/core';
import { useNode } from '@qnot/vue';
import QnGroup from './QnGroup.vue';
import QnRule from './QnRule.vue';

const props = defineProps<{ id: NodeId }>();
const node = useNode(props.id);
</script>

<template>
  <QnGroup v-if="node.kind === 'group'" :id="id" />
  <QnRule v-else :id="id" />
</template>
