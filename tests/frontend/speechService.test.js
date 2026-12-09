import { describe, expect, it } from 'vitest';
import {
  detectSpeechLang,
  pickBestVoice,
  stripMarkdownForSpeech,
} from '../../src/services/speechService';

describe('Speech Service Helpers', () => {
  it('strips markdown formatting and page citations for clean audio', () => {
    const input = '## Heading\n**Deadlock** occurs when `P1` waits [Page 2].\n```js\nconst x=1;\n```';
    const cleaned = stripMarkdownForSpeech(input);
    expect(cleaned).not.toContain('**');
    expect(cleaned).not.toContain('[Page 2]');
    expect(cleaned).toContain('Deadlock occurs when P1 waits');
  });

  it('detects Devanagari Hindi vs English speech languages', () => {
    expect(detectSpeechLang('डेडलॉक क्या होता है?', 'en')).toBe('hi-IN');
    expect(detectSpeechLang('Explain virtual memory', 'en')).toBe('en-IN');
    expect(detectSpeechLang('Explain virtual memory', 'hi')).toBe('hi-IN');
  });

  it('picks matching Indian English or Hindi voice gracefully', () => {
    const voices = [
      { name: 'US English', lang: 'en-US' },
      { name: 'Hindi India', lang: 'hi-IN' },
      { name: 'India English', lang: 'en-IN' },
    ];
    expect(pickBestVoice(voices, 'hi-IN')?.name).toBe('Hindi India');
    expect(pickBestVoice(voices, 'en-IN')?.name).toBe('India English');
  });
});
