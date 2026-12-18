import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/db/db';
import { ROOT } from '@/domain/types';
import { makeCategory } from '@/test/factories';
import { ItemForm } from './ItemForm';

beforeEach(async () => {
  await db.delete();
  await db.open();
  localStorage.clear();
});

describe('ItemForm', () => {
  it('validates required fields, references and links before saving', async () => {
    const user = userEvent.setup();
    const onDone = vi.fn<(categoryId: string) => void>();
    const categories = [makeCategory({ id: 'cat-1', name: 'সকালের যিকির', section: 'azkar' })];
    render(
      <ItemForm
        section="azkar"
        categories={categories}
        initialCategoryId="cat-1"
        onDone={onDone}
      />,
    );

    await user.click(screen.getByRole('button', { name: /সংরক্ষণ করুন/ }));
    expect(await screen.findByText('নাম দিন')).toBeInTheDocument();
    expect(screen.getByText('সংক্ষিপ্ত বাণী দিন')).toBeInTheDocument();
    expect(screen.getByText('সংখ্যা দিন')).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/আযকার-এর নাম/), 'সুবহানাল্লাহ');
    await user.type(screen.getByLabelText(/সংক্ষিপ্ত বাণী/), 'আল্লাহর পবিত্রতা ঘোষণা');
    await user.type(screen.getByLabelText(/সংখ্যা/), '৩৩');

    const [quranAdd] = screen.getAllByRole('button', { name: 'রেফারেন্স যোগ করুন' });
    await user.click(quranAdd!);
    await user.type(screen.getByLabelText(/শিরোনাম/), 'সূরা আহযাব : ৪১');
    const [addReferenceLink] = screen.getAllByRole('button', { name: /লিংক যোগ করুন/ });
    await user.click(addReferenceLink!);
    await user.click(addReferenceLink!);
    const linkInputs = screen.getAllByLabelText('লিংক');
    await user.type(linkInputs[0]!, 'not a url');
    await user.type(linkInputs[1]!, 'also not a url');

    await user.click(screen.getByRole('radio', { name: /প্রতি সপ্তাহ/ }));
    await user.click(screen.getByRole('button', { name: /সংরক্ষণ করুন/ }));
    expect(await screen.findAllByText(/সঠিক লিংক দিন/)).toHaveLength(2);
    const describedBy = linkInputs.map((input) => input.getAttribute('aria-describedby'));
    expect(describedBy.every(Boolean)).toBe(true);
    expect(new Set(describedBy).size).toBe(2);
    for (const id of describedBy) {
      expect(document.getElementById(id!)).toHaveAttribute('role', 'alert');
    }
    expect(screen.getByText('অন্তত একটি বার নির্বাচন করুন')).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();

    await user.clear(linkInputs[0]!);
    await user.type(linkInputs[0]!, 'https://quran.com/33/41');
    await user.clear(linkInputs[1]!);
    await user.type(linkInputs[1]!, 'https://example.com');
    await user.click(screen.getByRole('button', { name: 'শুক্রবার' }));
    await user.click(screen.getByRole('button', { name: /সংরক্ষণ করুন/ }));

    await waitFor(() => expect(onDone).toHaveBeenCalledWith('cat-1'));
    const [saved] = await db.items.toArray();
    expect(saved).toMatchObject({
      section: 'azkar',
      categoryId: 'cat-1',
      name: 'সুবহানাল্লাহ',
      count: 33,
      recurrence: { type: 'weekly', weekdays: [5] },
    });
    expect(saved?.quranRefs[0]).toMatchObject({
      label: 'সূরা আহযাব : ৪১',
      links: [{ url: 'https://quran.com/33/41' }, { url: 'https://example.com' }],
    });
  });

  it('has no count field outside azkar', () => {
    render(<ItemForm section="amal" categories={[]} initialCategoryId={ROOT} onDone={() => {}} />);
    expect(screen.queryByLabelText(/সংখ্যা/)).not.toBeInTheDocument();
  });
});
