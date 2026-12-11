import { PerformanceControls } from "../../../../components/PerformanceControls";
import { PerformanceTable } from "../../../../components/PerformanceTable";
import { Section } from "../../../../components/Section";
import { withErrorWrapper } from "../../../../hocs/withErrorWrapper";
import { withLocale } from "../../../../hocs/withLocale";

export const Page = withLocale(
  withErrorWrapper(() => (
    <>
      <Section>
        <PerformanceControls />
      </Section>

      <Section wide>
        <PerformanceTable />
      </Section>
    </>
  )),
);
