'use client';

import React from 'react';
import { Clapperboard, FileText, Settings } from 'lucide-react';
import { AdminPageHeader, EmptyState } from '@/components/admin/ui';

const SECTIONS = {
  course: { title: 'Course', icon: Clapperboard, description: 'Manage the video courses.' },
  'web-content': { title: 'Web content', icon: FileText, description: 'Manage the text and pages of the website.' },
  setting: { title: 'Setting', icon: Settings, description: 'Manage the admin settings.' },
};

/** An admin page that has its route but is not designed yet. */
export function PlaceholderScreen({ section }: { section: keyof typeof SECTIONS }) {
  const { title, icon, description } = SECTIONS[section];
  return (
    <>
      <AdminPageHeader title={title} description={description} />
      <EmptyState icon={icon} title="Nothing here yet">
        This page is not designed yet.
      </EmptyState>
    </>
  );
}
