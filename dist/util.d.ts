export type PackageJson = {
    name: string;
    version: string;
    repository?: {
        url: string;
    };
    scripts?: Record<string, string>;
};
export declare function readPackageJson(): PackageJson;
export declare function run(cmd: string, args: string[]): void;
export declare function printConsumerSnippet(pkg: PackageJson): void;
//# sourceMappingURL=util.d.ts.map