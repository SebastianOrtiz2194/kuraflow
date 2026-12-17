'use client';

import React from 'react';
import { ExplanationBody } from '@/lib/types';
import './ExplanationRenderer.css';

interface ExplanationRendererProps {
  title: string | null;
  body: ExplanationBody;
}

export function ExplanationRenderer({ title, body }: ExplanationRendererProps) {
  return (
    <div className="explanation-renderer">
      {title && (
        <h2 className="explanation-title">{title}</h2>
      )}

      <div
        className="explanation-body"
        dangerouslySetInnerHTML={{ __html: body.html }}
      />

      {body.tips && body.tips.length > 0 && (
        <div className="explanation-tips">
          <div className="tips-header">
            <span className="tips-icon">💡</span>
            <span className="tips-label">Tips</span>
          </div>
          <ul className="tips-list">
            {body.tips.map((tip, index) => (
              <li key={index} className="tip-item">{tip}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
