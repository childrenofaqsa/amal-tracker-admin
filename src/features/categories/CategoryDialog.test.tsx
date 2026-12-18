import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ROOT } from '@/domain/types';
import { CategoryDialog } from './CategoryDialog';

describe('CategoryDialog', () => {
  it('uses Bengali accessible names and keeps icon and color choices keyboard operable', async () => {
    const user = userEvent.setup();
    render(
      <CategoryDialog
        section="amal"
        categories={[]}
        mode={{ kind: 'create', parentId: ROOT }}
        onClose={() => {}}
      />,
    );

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
