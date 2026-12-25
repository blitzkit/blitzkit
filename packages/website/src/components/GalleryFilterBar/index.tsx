import type { GalleryGrade } from "@blitzkit/protos";
import { CheckIcon, PlayIcon } from "@radix-ui/react-icons";
import { useCallback, type ReactNode } from "react";
import type { Soapstone } from "soapstone";
import { GALLERY_GRADE_COLORS, GALLERY_GRADE_KEYS } from "../../config/gallery";
import { useStrings } from "../../hooks/useStrings";
import type { GalleryFilters } from "../../types/galleryFilters";
import { Button } from "../Button";
import { FilterBar } from "../FilterBar";
import { FilterMenu } from "../FilterMenu";
import { FilterMenuOption } from "../FilterMenuOption";

interface GalleryFilterBarProps {
  filters: Soapstone<GalleryFilters>;
  // The gallery's own filters, between grade and animated
  children?: ReactNode;
}

interface GalleryFilterProps {
  filters: Soapstone<GalleryFilters>;
}

export function GalleryFilterBar({ filters, children }: GalleryFilterBarProps) {
  // Search has its own field and stays
  const reset = useCallback(() => {
    filters.set({
      ...filters.initial,
      search: filters.state.search,
    });
  }, [filters]);

  return (
    <FilterBar onReset={reset}>
      <GradeFilter filters={filters} />
      {children}
      <AnimatedFilter filters={filters} />
    </FilterBar>
  );
}

// None selected shows every grade
function GradeFilter({ filters }: GalleryFilterProps) {
  const strings = useStrings();
  const selected = filters.use((state) => state.grades);

  const toggle = useCallback(
    (grade: GalleryGrade) => {
      filters.mutate((draft) => {
        draft.grades = draft.grades.includes(grade)
          ? draft.grades.filter((other) => other !== grade)
          : [...draft.grades, grade].sort();
      });
    },
    [filters],
  );

  const clear = useCallback(() => {
    filters.mutate((draft) => {
      draft.grades = [];
    });
  }, [filters]);

  return (
    <FilterMenu
      trigger={strings.gallery.grade}
      count={selected.length}
      onClear={clear}
    >
      {[...GALLERY_GRADE_KEYS].map(([grade, key]) => (
        <FilterMenuOption
          key={grade}
          data-accent={GALLERY_GRADE_COLORS.get(grade)}
          checked={selected.includes(grade)}
          value={grade}
          onToggle={toggle}
        >
          {strings.gallery.grades[key]}
        </FilterMenuOption>
      ))}
    </FilterMenu>
  );
}

function AnimatedFilter({ filters }: GalleryFilterProps) {
  const strings = useStrings();
  const animated = filters.use((state) => state.animated);

  const toggle = useCallback(() => {
    filters.mutate((draft) => {
      draft.animated = !draft.animated;
    });
  }, [filters]);

  return (
    <Button
      color="gray"
      variant={animated ? "solid" : "soft"}
      highContrast
      onClick={toggle}
    >
      {animated ? <CheckIcon /> : <PlayIcon />}
      {strings.gallery.animated}
    </Button>
  );
}
