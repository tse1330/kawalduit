import { useEffect, useState } from 'react';
import { fetchLatestAppVersion, getInitialAppVersion } from '../lib/version';

export default function useAppVersion() {
  const [version, setVersion] = useState(getInitialAppVersion);

  useEffect(() => {
    let active = true;
    fetchLatestAppVersion().then((latest) => {
      if (active && latest) {
        setVersion((prev) => (prev === latest ? prev : latest));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return version;
}
