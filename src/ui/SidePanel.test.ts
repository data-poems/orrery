// @vitest-environment jsdom
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import SidePanel from './SidePanel';

const renderPanel = (open: boolean) => renderToStaticMarkup(createElement(SidePanel, {
  accent: '#7ee7d8',
  layerState: {},
  onAction: vi.fn(),
  open,
  onOpenChange: vi.fn(),
}));

describe('SidePanel controlled state', () => {
  it('renders from the parent-owned open state used by Android Back', () => {
    expect(renderPanel(true)).toContain('transform:translateX(0)');
    expect(renderPanel(false)).toContain('transform:translateX(100%)');
  });

  it('adds a side inset to its width instead of squeezing the buttons', () => {
    // An iPhone held sideways, or an iPhone Duo's status area. Taken out of
    // the width, it broke words such as "constellations" in two.
    const html = renderPanel(true);
    expect(html).toContain('width:min(88vw, 320px + env(safe-area-inset-right,0px))');
    expect(html).toContain('padding-right:calc(14px + env(safe-area-inset-right,0px))');
  });

  it('lets enlarged control labels grow their rows and scale buttons wrap', () => {
    const doc = document.implementation.createHTMLDocument();
    doc.body.innerHTML = renderPanel(true);
    const buttons = Array.from(doc.querySelectorAll('button'));
    for (const label of ['Replay cinematic tour', 'Near-Earth objects', 'Meteor showers']) {
      const button = buttons.find(item => item.textContent?.includes(label))!;
      expect(button.style.height).toBe('');
      expect(button.style.minHeight).toBe('48px');
    }
    // Two to a row, on or off, each with its state in aria-pressed.
    expect(buttons.filter(item => item.hasAttribute('aria-pressed'))).toHaveLength(8);
    const inner = buttons.find(item => item.textContent === 'Inner')!;
    expect(inner.parentElement?.style.flexWrap).toBe('wrap');
    expect(inner.style.height).toBe('');
    expect(inner.style.minHeight).toBe('48px');
  });
});
