import Form from 'next/form';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/atoms/input';
import { Button } from '@/components/atoms/button';

export interface SearchFormProps {
  /** The page to search, e.g. `/admin/settings/users`. Results come back as `?q=`. */
  action: string;
  /** The current search, so the field shows it after the page reloads. */
  defaultValue?: string;
  /** Accessible name of the field. */
  label: string;
  placeholder?: string;
  testId?: string;
}

/**
 * A search box that submits to the URL (`?q=`). `next/form` turns the submit
 * into a client navigation, and it still works before JavaScript loads. A new
 * search drops `page`, so results start from the first page.
 */
const SearchForm = (props: SearchFormProps) => {
  const { action, defaultValue = '', label, placeholder, testId } = props;

  return (
    <Form action={action} role="search" className="flex w-full max-w-md items-center gap-2">
      <div className="relative flex-1">
        <Search
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
          aria-hidden="true"
        />
        <Input
          // Re-mounts on a new search, so the field matches the URL after back/forward.
          key={defaultValue}
          type="search"
          name="q"
          defaultValue={defaultValue}
          aria-label={label}
          placeholder={placeholder}
          maxLength={100}
          className="pl-9"
          data-testid={testId}
        />
      </div>
      <Button type="submit" variant="outline">
        Search
      </Button>
      {defaultValue && (
        <Button variant="ghost" size="icon" asChild>
          <Link href={action} aria-label="Clear search">
            <X aria-hidden="true" />
          </Link>
        </Button>
      )}
    </Form>
  );
};

export default SearchForm;
