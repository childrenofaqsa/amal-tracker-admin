import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ROOT } from '@/domain/types';
import { CategoryForm } from './CategoryDialog';

describe('CategoryForm', () => {
  it('preserves the selected parent and keeps icon and color choices keyboard operable', async () => {
    const user = userEvent.setup();
    render(
      <CategoryForm
        section="amal"
        categories={[
          {
            id: 'parent-1',
            section: 'amal',
            parentId: ROOT,
            name: 'ইবাদত',
            order: 0,
            createdAt: 0,
            updatedAt: 0,
            deletedAt: null,
            syncState: 'synced',
          },
        ]}
        mode={{ kind: 'create', parentId: 'parent-1' }}
        onDone={() => {}}
      />,
    );

    expect(screen.getByRole('combobox', { name: 'মূল ক্যাটাগরি' })).toHaveValue('parent-1');
    const iconGroup = within(screen.getByRole('group', { name: 'আইকন' }));
    const colorGroup = within(screen.getByRole('group', { name: 'রং' }));

    expect(
      iconGroup.getAllByRole('button').map((button) => button.getAttribute('aria-label')),
    ).toEqual([
      'পাতা',
      'ঐতিহাসিক স্থাপনা',
      'চাঁদ',
      'সূর্য',
      'হৃদয়',
      'সেবার হাত',
      'মানুষের দল',
      'বাড়ি',
      'কর্মজীবন',
      'বই',
      'ঝিলিক',
      'তারা',
      'সুরক্ষা',
      'পানির ফোঁটা',
    ]);
    expect(
      colorGroup.getAllByRole('button').map((button) => button.getAttribute('aria-label')),
    ).toEqual(['পান্না সবুজ', 'গোলাপি', 'আকাশি', 'সোনালি', 'বেগুনি', 'নীলাভ সবুজ']);
    expect(iconGroup.getByRole('button', { name: 'চাঁদ' })).toHaveAttribute('aria-pressed', 'false');
    expect(colorGroup.getByRole('button', { name: 'বেগুনি' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.queryByRole('button', { name: 'moon' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'violet' })).not.toBeInTheDocument();

    iconGroup.getByRole('button', { name: 'চাঁদ' }).focus();
    await user.keyboard(' ');
    expect(iconGroup.getByRole('button', { name: 'চাঁদ' })).toHaveAttribute('aria-pressed', 'true');

    colorGroup.getByRole('button', { name: 'বেগুনি' }).focus();
    await user.keyboard('{Enter}');
    expect(colorGroup.getByRole('button', { name: 'বেগুনি' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
