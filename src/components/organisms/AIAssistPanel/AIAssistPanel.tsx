'use client';

import { useId, useState, type FormEvent } from 'react';
import { Sparkles, X } from 'lucide-react';

import { generateParagraphAction } from '@/app/actions/ai-writing';
import { Button } from '@/components/atoms/button';
import { fieldClass } from '@molecules/EditorField/EditorField';
import SubmitButton from '@molecules/SubmitButton/SubmitButton';

export interface AIAssistPanelProps {
  /** Replace the assist block with this text as paragraphs. */
  onInsert: (text: string) => void;
  /** Remove the assist block without inserting anything. */
  onDiscard: () => void;
}

type Revision = { text: string; feedback: string };

/**
 * The writing assistant: Helps to write paragrhas
 * idea -> paragraph -> feedback -> revised paragraph, then insert.
 */
export default function AIAssistPanel({ onInsert, onDiscard }: AIAssistPanelProps) {
  const [idea, setIdea] = useState('');
  const [feedback, setFeedback] = useState('');
  const [text, setText] = useState<string | null>(null);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A post can hold more than one assist block at once.
  const fieldId = useId();

  const generate = async (nextRevisions: Revision[]) => {
    setIsPending(true);
    setError(null);

    try {
      const result = await generateParagraphAction({ idea, revisions: nextRevisions });

      if (!result.success) {
        setError(
          result.error || Object.values(result.errors ?? {}).join(', ') || 'Something went wrong',
        );
        return;
      }

      setText(result.data);
      setRevisions(nextRevisions);
      setFeedback('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsPending(false);
    }
  };

  const onGenerate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void generate([]);
  };

  const onRefine = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (text) void generate([...revisions, { text, feedback: feedback.trim() }]);
  };

  return (
    <div className="border-input bg-background my-2 space-y-3 rounded-lg border p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-foreground flex items-center gap-2 text-sm font-medium">
          <Sparkles className="size-4" aria-hidden="true" />
          AI assist
        </p>
        <Button variant="ghost" size="icon-sm" onClick={onDiscard} aria-label="Discard AI assist">
          <X />
        </Button>
      </div>

      {text === null ? (
        <form onSubmit={onGenerate} className="space-y-3">
          <label htmlFor={`${fieldId}-idea`} className="block text-sm font-medium">
            What should this paragraph say?
          </label>
          <textarea
            id={`${fieldId}-idea`}
            value={idea}
            onChange={(event) => setIdea(event.target.value)}
            rows={3}
            disabled={isPending}
            className={`${fieldClass} resize-y text-sm`}
            autoFocus
          />
          <div className="flex justify-end">
            <SubmitButton
              size="sm"
              loading={isPending}
              loadingText="Writing..."
              disabled={!idea.trim()}
            >
              <Sparkles />
              Generate
            </SubmitButton>
          </div>
        </form>
      ) : (
        <>
          <p
            className={`border-input text-foreground/90 rounded-md border p-3 text-sm leading-relaxed whitespace-pre-wrap ${isPending ? 'opacity-50' : ''}`}
          >
            {text}
          </p>
          <form onSubmit={onRefine} className="space-y-3">
            <label htmlFor={`${fieldId}-feedback`} className="block text-sm font-medium">
              Refine
            </label>
            <textarea
              id={`${fieldId}-feedback`}
              value={feedback}
              onChange={(event) => setFeedback(event.target.value)}
              placeholder="e.g. Shorter, less formal..."
              rows={2}
              disabled={isPending}
              className={`${fieldClass} resize-y text-sm`}
            />
            <div className="flex justify-end gap-2">
              <SubmitButton
                variant="outline"
                size="sm"
                loading={isPending}
                loadingText="Revising..."
                disabled={!feedback.trim()}
              >
                Refine
              </SubmitButton>
              <Button type="button" size="sm" onClick={() => onInsert(text)} disabled={isPending}>
                Insert
              </Button>
            </div>
          </form>
        </>
      )}

      {error && (
        <p className="text-destructive text-sm" role="alert">
          ❌ {error}
        </p>
      )}
    </div>
  );
}
