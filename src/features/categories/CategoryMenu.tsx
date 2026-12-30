import { Link } from '@tanstack/react-router';
import { ArrowUpDown, EllipsisVertical, FolderPlus, FolderTree, Trash2 } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { Button } from '@/components/ui/button';
import { ROOT, type Section } from '@/domain/types';

const menuItem =
  'flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium outline-none data-highlighted:bg-stone-100 [&_svg]:size-4';

export function CategoryMenu({ section, parentId }: { section: Section; parentId: string }) {
  const cat = parentId === ROOT ? undefined : parentId;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="outline" size="icon" aria-label="ক্যাটাগরি মেনু">
          <EllipsisVertical />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className="z-40 min-w-56 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-lg"
        >
          <DropdownMenu.Item asChild>
            <Link
              to="/$section/categories/new"
              params={{ section }}
              search={{ parent: parentId, cat: parentId }}
              state={{ categoryCreateOrigin: true }}
              className={menuItem}
            >
              <FolderPlus /> {cat ? 'উপ-ক্যাটাগরি যোগ করুন' : 'ক্যাটাগরি যোগ করুন'}
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild>
            <Link
              to="/$section/categories"
              params={{ section }}
              search={{ cat, action: 'reorder' }}
              className={menuItem}
            >
              <ArrowUpDown /> ক্যাটাগরি সাজান
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild>
            <Link
              to="/$section/categories"
              params={{ section }}
              search={{ cat }}
              className={menuItem}
            >
              <FolderTree /> ক্যাটাগরি ব্যবস্থাপনা
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-stone-100" />
          <DropdownMenu.Item asChild>
            <Link
              to="/$section/categories"
              params={{ section }}
              search={{ cat, action: 'remove' }}
              className={`${menuItem} text-rose-700`}
            >
              <Trash2 /> ক্যাটাগরি মুছুন
            </Link>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
