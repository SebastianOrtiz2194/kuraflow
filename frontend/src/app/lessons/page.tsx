'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { MainLayout } from '@/components/layout/MainLayout';
import { SearchButton } from '@/components/layout/Search';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { API_BASE_URL, apiFetch } from '@/lib/session';
import { Clock, Zap } from 'lucide-react';
import './lessons.css';

interface Language {
  id: string;
  code: string;
  name: string;
  framework: string;
}

interface Level {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
}

interface Module {
  id: string;
  type: string;
  title: string;
  description: string;
  sortOrder: number;
}

interface Lesson {
  id: string;
  title: string;
  description: string;
  sortOrder: number;
  estimatedMinutes: number;
  xpReward: number;
}

export default function LessonsPage() {
  const [languages, setLanguages] = useState<Language[]>([]);
  const [selectedLangCode, setSelectedLangCode] = useState('ja');
  const [levels, setLevels] = useState<Level[]>([]);
  const [selectedLevelId, setSelectedLevelId] = useState<string | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);

  const [loadingLanguages, setLoadingLanguages] = useState(true);
  const [levelsLoadedFor, setLevelsLoadedFor] = useState<string | null>(null);
  const [modulesLoadedFor, setModulesLoadedFor] = useState<string | null>(null);
  const [lessonsLoadedFor, setLessonsLoadedFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedLang = languages.find(l => l.code === selectedLangCode);
  const loadingLevels = !!selectedLang && levelsLoadedFor !== selectedLang.id;
  const loadingModules = !!selectedLevelId && modulesLoadedFor !== selectedLevelId;
  const loadingLessons = !!selectedModuleId && lessonsLoadedFor !== selectedModuleId;

  useEffect(() => {
    apiFetch(`${API_BASE_URL}/content/languages`)
      .then(r => {
        if (!r.ok) throw new Error(`Failed to load languages (${r.status})`);
        return r.json();
      })
      .then(data => {
        setLanguages(data);
        if (data && data.length > 0) {
          const hasJa = data.some((l: Language) => l.code === 'ja');
          if (!hasJa) {
            setSelectedLangCode(data[0].code);
          }
        }
      })
      .catch(err => setError(err.message || 'Failed to load languages'))
      .finally(() => setLoadingLanguages(false));
  }, []);

  useEffect(() => {
    const langId = selectedLang?.id;
    if (!langId) return;
    let cancelled = false;
    apiFetch(`${API_BASE_URL}/content/levels?languageId=${langId}`)
      .then(r => {
        if (!r.ok) throw new Error(`Failed to load levels (${r.status})`);
        return r.json();
      })
      .then(data => {
        if (cancelled) return;
        const fetchedLevels = data.content || [];
        setLevels(fetchedLevels);
        setLevelsLoadedFor(langId);
        setSelectedLevelId(fetchedLevels.length > 0 ? fetchedLevels[0].id : null);
        setModules([]);
        setLessons([]);
        setSelectedModuleId(null);
      })
      .catch(err => {
        if (cancelled) return;
        setError(err.message || 'Failed to load levels');
        setLevelsLoadedFor(langId);
      });
    return () => { cancelled = true; };
  }, [selectedLang?.id]);

  useEffect(() => {
    if (!selectedLevelId) return;
    let cancelled = false;
    apiFetch(`${API_BASE_URL}/content/modules?levelId=${selectedLevelId}`)
      .then(r => {
        if (!r.ok) throw new Error(`Failed to load modules (${r.status})`);
        return r.json();
      })
      .then(data => {
        if (cancelled) return;
        const fetchedModules = data.content || [];
        setModules(fetchedModules);
        setModulesLoadedFor(selectedLevelId);
        setSelectedModuleId(fetchedModules.length > 0 ? fetchedModules[0].id : null);
        setLessons([]);
      })
      .catch(err => {
        if (cancelled) return;
        setError(err.message || 'Failed to load modules');
        setModulesLoadedFor(selectedLevelId);
      });
    return () => { cancelled = true; };
  }, [selectedLevelId]);

  useEffect(() => {
    if (!selectedModuleId) return;
    let cancelled = false;
    apiFetch(`${API_BASE_URL}/content/lessons?moduleId=${selectedModuleId}`)
      .then(r => {
        if (!r.ok) throw new Error(`Failed to load lessons (${r.status})`);
        return r.json();
      })
      .then(data => {
        if (cancelled) return;
        setLessons(data.content || []);
        setLessonsLoadedFor(selectedModuleId);
      })
      .catch(err => {
        if (cancelled) return;
        setError(err.message || 'Failed to load lessons');
        setLessonsLoadedFor(selectedModuleId);
      });
    return () => { cancelled = true; };
  }, [selectedModuleId]);

  const handleModuleClick = (moduleId: string) => {
    setSelectedModuleId(moduleId);
  };

  return (
    <MainLayout>
      <div className="lessons-page">
        {error && !loadingLanguages && !loadingLevels && !loadingModules && !loadingLessons && (
          <div className="lessons-error">
            <p>{error}</p>
          </div>
        )}

        <header className="lessons-header">
          <div className="page-title-row">
            <h1>Lessons</h1>
            <SearchButton className="round-button"><span className="sr-only">Search</span></SearchButton>
          </div>
          <div className="language-tabs">
            {loadingLanguages ? (
              <p style={{ color: 'var(--color-soft)' }}>Loading languages...</p>
            ) : languages.length === 0 ? (
              <p style={{ color: 'var(--color-soft)' }}>No languages available.</p>
            ) : (
              languages.map(lang => (
                <button
                  key={lang.code}
                  className={`lang-tab ${selectedLangCode === lang.code ? 'active' : ''}`}
                  onClick={() => setSelectedLangCode(lang.code)}
                >
                  {lang.name} ({lang.framework})
                </button>
              ))
            )}
          </div>
        </header>

        <section className="levels-section">
          <h2>Levels</h2>
          {loadingLevels ? (
            <div className="levels-grid">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton-item skeleton-level-card" />
              ))}
            </div>
          ) : levels.length > 0 ? (
            <div className="levels-grid">
              {levels.map(level => (
                <button
                  key={level.id}
                  className={`level-card ${selectedLevelId === level.id ? 'active' : ''}`}
                  onClick={() => setSelectedLevelId(level.id)}
                >
                  <span className="level-code">{level.code}</span>
                  <span className="level-name">{level.name}</span>
                </button>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--color-soft)' }}>No levels found for this language.</p>
          )}
        </section>

        {(loadingModules || modules.length > 0) && (
          <section className="modules-section">
            <h2>Modules</h2>
            {loadingModules ? (
              <div className="modules-grid">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="skeleton-item skeleton-module-card" />
                ))}
              </div>
            ) : (
              <div className="modules-grid">
                {modules.map(mod => (
                  <Card
                    key={mod.id}
                    className={`module-card ${selectedModuleId === mod.id ? 'selected' : ''}`}
                    onClick={() => handleModuleClick(mod.id)}
                  >
                    <CardContent>
                      <div className="module-type-badge">{mod.type}</div>
                      <h3 className="module-title">{mod.title}</h3>
                      <p className="module-desc">{mod.description}</p>
                      <div className="module-footer">
                        <Button
                          variant={selectedModuleId === mod.id ? 'primary' : 'outline'}
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleModuleClick(mod.id);
                          }}
                        >
                          {selectedModuleId === mod.id ? 'Viewing Lessons' : 'View Lessons'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}

        {(loadingLessons || lessons.length > 0) && (
          <section className="lesson-list-section">
            <h2>Lessons</h2>
            {loadingLessons ? (
              <div className="lesson-grid">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="skeleton-item skeleton-lesson-card" />
                ))}
              </div>
            ) : (
              <div className="lesson-grid">
                {lessons.map(lesson => (
                  <Card key={lesson.id} className="lesson-card">
                    <CardContent>
                      <h3 className="lesson-title">{lesson.title}</h3>
                      <p className="lesson-desc">{lesson.description}</p>
                      <div className="lesson-meta" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Clock size={13} /> {lesson.estimatedMinutes} min
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Zap size={13} className="text-gold fill-gold" /> +{lesson.xpReward} XP
                        </span>
                      </div>
                      <Link href={`/lesson/${lesson.id}`}>
                        <Button variant="outline" size="sm" style={{ width: '100%' }}>
                          Start Lesson
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}

        {!loadingModules && modules.length === 0 && selectedLevelId && (
          <p style={{ color: 'var(--color-soft)', textAlign: 'center' }}>No modules found for this level.</p>
        )}
      </div>
    </MainLayout>
  );
}
