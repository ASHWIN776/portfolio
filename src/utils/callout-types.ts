import {
  Bug,
  CircleCheck,
  CircleX,
  Flag,
  Info,
  Lightbulb,
  OctagonAlert,
  ScrollText,
  TriangleAlert,
  type AstroComponent,
} from '@lucide/astro';

export interface CalloutType {
  defaultTitle: string;
  bgClass: string;
  textClass: string;
  icon: AstroComponent;
}

export const calloutTypes = {
  note: {
    defaultTitle: 'Note',
    bgClass: 'bg-callout-note-bg',
    textClass: 'text-callout-note-text',
    icon: Info,
  },
  tip: {
    defaultTitle: 'Tip',
    bgClass: 'bg-callout-tip-bg',
    textClass: 'text-callout-tip-text',
    icon: Lightbulb,
  },
  important: {
    defaultTitle: 'Important',
    bgClass: 'bg-callout-important-bg',
    textClass: 'text-callout-important-text',
    icon: Flag,
  },
  warning: {
    defaultTitle: 'Warning',
    bgClass: 'bg-callout-warning-bg',
    textClass: 'text-callout-warning-text',
    icon: TriangleAlert,
  },
  danger: {
    defaultTitle: 'Danger',
    bgClass: 'bg-callout-danger-bg',
    textClass: 'text-callout-danger-text',
    icon: OctagonAlert,
  },
  error: {
    defaultTitle: 'Error',
    bgClass: 'bg-callout-danger-bg',
    textClass: 'text-callout-danger-text',
    icon: CircleX,
  },
  success: {
    defaultTitle: 'Success',
    bgClass: 'bg-callout-success-bg',
    textClass: 'text-callout-success-text',
    icon: CircleCheck,
  },
  bug: {
    defaultTitle: 'Bug',
    bgClass: 'bg-callout-bug-bg',
    textClass: 'text-callout-bug-text',
    icon: Bug,
  },
  summary: {
    defaultTitle: 'Summary',
    bgClass: 'bg-callout-summary-bg',
    textClass: 'text-callout-summary-text',
    icon: ScrollText,
  },
} satisfies Record<string, CalloutType>;

export type CalloutTypeKey = keyof typeof calloutTypes;

export function getCalloutConfig(type: string): CalloutType {
  const normalizedType = type.toLowerCase() as CalloutTypeKey;
  return calloutTypes[normalizedType] || calloutTypes.note;
}
