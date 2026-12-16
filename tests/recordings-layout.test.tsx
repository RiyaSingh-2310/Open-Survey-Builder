import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { RecordingsTab } from '@/features/survey-editor/components/RecordingsTab';

vi.mock('@/hooks/survey/useRecordingManagement', () => ({
  useRecordingManagement: () => ({
    recordings: [
      {
        id: 'rec-1',
        recording_url: 'https://example.com/rec-1.mp4',
        recording_type: 'screen-webcam',
        file_format: 'mp4',
        duration_seconds: 125,
        file_size_bytes: 2_621_440,
        created_at: '2026-03-25T09:15:00.000Z',
        response_id: 'resp-1',
        question_id: 'q-1',
      },
    ],
    isLoading: false,
    selectedRecording: null,
    handlePlay: vi.fn(),
    handleDownload: vi.fn(),
    handleDelete: vi.fn(),
    closePlayer: vi.fn(),
  }),
}));

vi.mock('@/features/survey-editor/components/RecordingPlayer', () => ({
  RecordingPlayer: () => null,
}));

describe('recordings layout shell', () => {
  it('renders the recordings management shell for mapped recordings', () => {
    const html = renderToStaticMarkup(
      <RecordingsTab surveyId="survey-1" />,
    );

    expect(html).toContain('Recordings');
    expect(html).toContain('1 recording');
    expect(html).toContain('MP4');
    expect(html).toContain('screen-webcam');
    expect(html).not.toContain('bg-[#fafaf8]');
  });
});
