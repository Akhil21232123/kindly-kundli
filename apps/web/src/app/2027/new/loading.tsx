import { CosmicLoader } from "@/components/loader/CosmicLoader";

export default function Loading() {
  return <CosmicLoader kind="page" overlay={false} label="Getting your 2027 questions" />;
}
