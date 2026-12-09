(globalThis.TURBOPACK || (globalThis.TURBOPACK = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/src/components/primitives/Button.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Button",
    ()=>Button
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
'use client';
;
;
function Button(param) {
    let { variant = 'primary', size = 'md', type = 'button', to, href, disabled = false, loading = false, iconOnly = false, block = false, leading, trailing, className = '', children, onClick, ...rest } = param;
    const classes = [
        'lm-btn',
        "lm-btn--".concat(variant),
        "lm-btn--".concat(size),
        iconOnly ? 'lm-btn--icon-only' : '',
        block ? 'lm-btn--block' : '',
        loading ? 'is-loading' : '',
        className
    ].filter(Boolean).join(' ');
    const content = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            loading && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "lm-btn__spinner",
                "aria-hidden": "true"
            }, void 0, false, {
                fileName: "[project]/src/components/primitives/Button.tsx",
                lineNumber: 52,
                columnNumber: 19
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "lm-btn__content ".concat(loading ? 'is-hidden' : ''),
                children: [
                    leading,
                    children,
                    trailing
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/primitives/Button.tsx",
                lineNumber: 53,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true);
    if (to) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
            href: to,
            className: classes,
            "aria-disabled": disabled || undefined,
            children: content
        }, void 0, false, {
            fileName: "[project]/src/components/primitives/Button.tsx",
            lineNumber: 63,
            columnNumber: 7
        }, this);
    }
    if (href) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
            href: href,
            className: classes,
            target: "_blank",
            rel: "noopener noreferrer",
            children: content
        }, void 0, false, {
            fileName: "[project]/src/components/primitives/Button.tsx",
            lineNumber: 71,
            columnNumber: 7
        }, this);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
        type: type,
        disabled: disabled,
        "aria-busy": loading || undefined,
        className: classes,
        onClick: (e)=>{
            if (disabled || loading) {
                e.preventDefault();
                return;
            }
            onClick === null || onClick === void 0 ? void 0 : onClick(e);
        },
        ...rest,
        children: content
    }, void 0, false, {
        fileName: "[project]/src/components/primitives/Button.tsx",
        lineNumber: 78,
        columnNumber: 5
    }, this);
}
_c = Button;
var _c;
__turbopack_context__.k.register(_c, "Button");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/primitives/Chip.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Chip",
    ()=>Chip
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
'use client';
;
function Chip(param) {
    let { active = false, toggleable = true, disabled = false, size = 'md', leading, trailing, children, onClick, onToggle, className = '' } = param;
    const classes = [
        'lm-chip',
        "lm-chip--".concat(size),
        active ? 'is-active' : '',
        disabled ? 'is-disabled' : '',
        className
    ].filter(Boolean).join(' ');
    const handleClick = (e)=>{
        if (disabled) return;
        onClick === null || onClick === void 0 ? void 0 : onClick(e);
        if (toggleable) onToggle === null || onToggle === void 0 ? void 0 : onToggle(!active);
    };
    if (toggleable) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
            type: "button",
            "aria-pressed": active,
            disabled: disabled,
            className: classes,
            onClick: handleClick,
            children: [
                leading,
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                    className: "lm-chip__label",
                    children: children
                }, void 0, false, {
                    fileName: "[project]/src/components/primitives/Chip.tsx",
                    lineNumber: 56,
                    columnNumber: 9
                }, this),
                trailing
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/primitives/Chip.tsx",
            lineNumber: 48,
            columnNumber: 7
        }, this);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: classes,
        onClick: handleClick,
        children: [
            leading,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "lm-chip__label",
                children: children
            }, void 0, false, {
                fileName: "[project]/src/components/primitives/Chip.tsx",
                lineNumber: 65,
                columnNumber: 7
            }, this),
            trailing
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/primitives/Chip.tsx",
        lineNumber: 63,
        columnNumber: 5
    }, this);
}
_c = Chip;
var _c;
__turbopack_context__.k.register(_c, "Chip");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/primitives/Dialog.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Dialog",
    ()=>Dialog
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2d$dom$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react-dom/index.js [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
function Dialog(param) {
    let { open, onClose, title = '', size = 'md', dismissible = true, dismissOnBackdrop = true, header, footer, children } = param;
    _s();
    const panelRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const titleId = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useId"])();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "Dialog.useEffect": ()=>{
            var _panelRef_current;
            if (!open) return;
            const prevFocus = document.activeElement;
            document.body.style.overflow = 'hidden';
            (_panelRef_current = panelRef.current) === null || _panelRef_current === void 0 ? void 0 : _panelRef_current.focus();
            const onKeyDown = {
                "Dialog.useEffect.onKeyDown": (e)=>{
                    if (e.key === 'Escape' && dismissible) {
                        onClose();
                    }
                }
            }["Dialog.useEffect.onKeyDown"];
            document.addEventListener('keydown', onKeyDown);
            return ({
                "Dialog.useEffect": ()=>{
                    document.body.style.overflow = '';
                    document.removeEventListener('keydown', onKeyDown);
                    prevFocus === null || prevFocus === void 0 ? void 0 : prevFocus.focus();
                }
            })["Dialog.useEffect"];
        }
    }["Dialog.useEffect"], [
        open,
        dismissible,
        onClose
    ]);
    if (!open || typeof document === 'undefined') return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2d$dom$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createPortal"])(/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "lm-dialog lm-dialog--".concat(size),
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": title ? titleId : undefined,
        onClick: (e)=>{
            if (e.target === e.currentTarget && dismissOnBackdrop && dismissible) {
                onClose();
            }
        },
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "lm-dialog__panel",
            ref: panelRef,
            tabIndex: -1,
            children: [
                (title || header) && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                    className: "lm-dialog__header",
                    children: [
                        header || /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                            id: titleId,
                            className: "lm-dialog__title",
                            children: title
                        }, void 0, false, {
                            fileName: "[project]/src/components/primitives/Dialog.tsx",
                            lineNumber: 70,
                            columnNumber: 15
                        }, this),
                        dismissible && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            className: "lm-dialog__close",
                            "aria-label": "Close dialog",
                            onClick: onClose,
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                viewBox: "0 0 24 24",
                                fill: "none",
                                stroke: "currentColor",
                                strokeWidth: "2",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                    d: "M18 6 6 18M6 6l12 12"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/primitives/Dialog.tsx",
                                    lineNumber: 82,
                                    columnNumber: 19
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/primitives/Dialog.tsx",
                                lineNumber: 81,
                                columnNumber: 17
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/components/primitives/Dialog.tsx",
                            lineNumber: 75,
                            columnNumber: 15
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/primitives/Dialog.tsx",
                    lineNumber: 68,
                    columnNumber: 11
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "lm-dialog__body",
                    children: children
                }, void 0, false, {
                    fileName: "[project]/src/components/primitives/Dialog.tsx",
                    lineNumber: 88,
                    columnNumber: 9
                }, this),
                footer && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("footer", {
                    className: "lm-dialog__footer",
                    children: footer
                }, void 0, false, {
                    fileName: "[project]/src/components/primitives/Dialog.tsx",
                    lineNumber: 89,
                    columnNumber: 20
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/primitives/Dialog.tsx",
            lineNumber: 66,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/primitives/Dialog.tsx",
        lineNumber: 55,
        columnNumber: 5
    }, this), document.body);
}
_s(Dialog, "hZ3zKkcMFitORBix0qGDmS57z2g=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useId"]
    ];
});
_c = Dialog;
var _c;
__turbopack_context__.k.register(_c, "Dialog");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/primitives/Drawer.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Drawer",
    ()=>Drawer
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2d$dom$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react-dom/index.js [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
function Drawer(param) {
    let { open, onClose, title = '', side = 'right', dismissible = true, header, footer, children } = param;
    _s();
    const panelRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const titleId = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useId"])();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "Drawer.useEffect": ()=>{
            var _panelRef_current;
            if (!open) return;
            const prevFocus = document.activeElement;
            document.body.style.overflow = 'hidden';
            (_panelRef_current = panelRef.current) === null || _panelRef_current === void 0 ? void 0 : _panelRef_current.focus();
            const onKeyDown = {
                "Drawer.useEffect.onKeyDown": (e)=>{
                    if (e.key === 'Escape' && dismissible) onClose();
                }
            }["Drawer.useEffect.onKeyDown"];
            document.addEventListener('keydown', onKeyDown);
            return ({
                "Drawer.useEffect": ()=>{
                    document.body.style.overflow = '';
                    document.removeEventListener('keydown', onKeyDown);
                    prevFocus === null || prevFocus === void 0 ? void 0 : prevFocus.focus();
                }
            })["Drawer.useEffect"];
        }
    }["Drawer.useEffect"], [
        open,
        dismissible,
        onClose
    ]);
    if (!open || typeof document === 'undefined') return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2d$dom$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createPortal"])(/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "lm-drawer lm-drawer--".concat(side),
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": title ? titleId : undefined,
        onClick: (e)=>{
            if (e.target === e.currentTarget && dismissible) onClose();
        },
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "lm-drawer__panel",
            ref: panelRef,
            tabIndex: -1,
            children: [
                (title || header) && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                    className: "lm-drawer__header",
                    children: [
                        header || /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                            id: titleId,
                            className: "lm-drawer__title",
                            children: title
                        }, void 0, false, {
                            fileName: "[project]/src/components/primitives/Drawer.tsx",
                            lineNumber: 64,
                            columnNumber: 15
                        }, this),
                        dismissible && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            className: "lm-drawer__close",
                            "aria-label": "Close drawer",
                            onClick: onClose,
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                viewBox: "0 0 24 24",
                                fill: "none",
                                stroke: "currentColor",
                                strokeWidth: "2",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                    d: "M18 6 6 18M6 6l12 12"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/primitives/Drawer.tsx",
                                    lineNumber: 76,
                                    columnNumber: 19
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/primitives/Drawer.tsx",
                                lineNumber: 75,
                                columnNumber: 17
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/components/primitives/Drawer.tsx",
                            lineNumber: 69,
                            columnNumber: 15
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/primitives/Drawer.tsx",
                    lineNumber: 62,
                    columnNumber: 11
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "lm-drawer__body",
                    children: children
                }, void 0, false, {
                    fileName: "[project]/src/components/primitives/Drawer.tsx",
                    lineNumber: 82,
                    columnNumber: 9
                }, this),
                footer && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("footer", {
                    className: "lm-drawer__footer",
                    children: footer
                }, void 0, false, {
                    fileName: "[project]/src/components/primitives/Drawer.tsx",
                    lineNumber: 83,
                    columnNumber: 20
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/primitives/Drawer.tsx",
            lineNumber: 60,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/primitives/Drawer.tsx",
        lineNumber: 51,
        columnNumber: 5
    }, this), document.body);
}
_s(Drawer, "hZ3zKkcMFitORBix0qGDmS57z2g=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useId"]
    ];
});
_c = Drawer;
var _c;
__turbopack_context__.k.register(_c, "Drawer");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/primitives/Pill.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Pill",
    ()=>Pill
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
;
function Pill(param) {
    let { tone = 'neutral', size = 'sm', leading, children, className = '' } = param;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: "lm-pill lm-pill--".concat(tone, " lm-pill--").concat(size, " ").concat(className).trim(),
        children: [
            leading,
            children
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/primitives/Pill.tsx",
        lineNumber: 22,
        columnNumber: 5
    }, this);
}
_c = Pill;
var _c;
__turbopack_context__.k.register(_c, "Pill");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/primitives/Skeleton.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Skeleton",
    ()=>Skeleton
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
;
const px = (v)=>v === undefined ? undefined : typeof v === 'number' ? "".concat(v, "px") : v;
function Skeleton(param) {
    let { width, height, radius, shape = 'rect', block = false, className = '' } = param;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: "lm-skeleton lm-skeleton--".concat(shape, " ").concat(block ? 'lm-skeleton--block' : '', " ").concat(className).trim(),
        style: {
            width: px(width),
            height: px(height),
            borderRadius: px(radius)
        },
        "aria-hidden": "true"
    }, void 0, false, {
        fileName: "[project]/src/components/primitives/Skeleton.tsx",
        lineNumber: 24,
        columnNumber: 5
    }, this);
}
_c = Skeleton;
var _c;
__turbopack_context__.k.register(_c, "Skeleton");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/primitives/Spinner.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Spinner",
    ()=>Spinner
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
;
function Spinner(param) {
    let { size = 'md', tone = 'ember', label = 'Loading' } = param;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: "lm-spinner lm-spinner--".concat(size, " lm-spinner--").concat(tone),
        role: "status",
        "aria-label": label,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
            className: "sr-only",
            children: label
        }, void 0, false, {
            fileName: "[project]/src/components/primitives/Spinner.tsx",
            lineNumber: 20,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/primitives/Spinner.tsx",
        lineNumber: 15,
        columnNumber: 5
    }, this);
}
_c = Spinner;
var _c;
__turbopack_context__.k.register(_c, "Spinner");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/primitives/Tabs.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Tabs",
    ()=>Tabs
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
function Tabs(param) {
    let { tabs, value, onChange, ariaLabel = 'Tabs', variant = 'underline' } = param;
    _s();
    const tablistRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const tabRefs = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])([]);
    const [indicator, setIndicator] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])({
        width: '0px',
        transform: 'translateX(0px)'
    });
    const activeIdx = tabs.findIndex((t)=>t.value === value);
    const updateIndicator = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "Tabs.useCallback[updateIndicator]": ()=>{
            const el = tabRefs.current[activeIdx];
            if (!el || !tablistRef.current) return;
            const parentRect = tablistRef.current.getBoundingClientRect();
            const rect = el.getBoundingClientRect();
            setIndicator({
                width: "".concat(rect.width, "px"),
                transform: "translateX(".concat(rect.left - parentRect.left, "px)")
            });
        }
    }["Tabs.useCallback[updateIndicator]"], [
        activeIdx
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "Tabs.useEffect": ()=>{
            updateIndicator();
            window.addEventListener('resize', updateIndicator);
            return ({
                "Tabs.useEffect": ()=>window.removeEventListener('resize', updateIndicator)
            })["Tabs.useEffect"];
        }
    }["Tabs.useEffect"], [
        updateIndicator,
        tabs.length
    ]);
    const onKeyDown = (e)=>{
        var _tabRefs_current_next;
        const last = tabs.length - 1;
        let next = activeIdx;
        if (e.key === 'ArrowRight') next = activeIdx === last ? 0 : activeIdx + 1;
        else if (e.key === 'ArrowLeft') next = activeIdx === 0 ? last : activeIdx - 1;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = last;
        else return;
        e.preventDefault();
        onChange(tabs[next].value);
        (_tabRefs_current_next = tabRefs.current[next]) === null || _tabRefs_current_next === void 0 ? void 0 : _tabRefs_current_next.focus();
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "lm-tabs lm-tabs--".concat(variant),
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            ref: tablistRef,
            className: "lm-tabs__list",
            role: "tablist",
            "aria-label": ariaLabel,
            onKeyDown: onKeyDown,
            children: [
                tabs.map((tab, idx)=>{
                    const isActive = tab.value === value;
                    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        ref: (el)=>{
                            tabRefs.current[idx] = el;
                        },
                        type: "button",
                        role: "tab",
                        "aria-selected": isActive,
                        "aria-controls": "panel-".concat(tab.value),
                        id: "tab-".concat(tab.value),
                        tabIndex: isActive ? 0 : -1,
                        className: "lm-tabs__tab ".concat(isActive ? 'is-active' : ''),
                        onClick: ()=>onChange(tab.value),
                        children: [
                            tab.count !== undefined && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "lm-tabs__count",
                                children: tab.count
                            }, void 0, false, {
                                fileName: "[project]/src/components/primitives/Tabs.tsx",
                                lineNumber: 92,
                                columnNumber: 17
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "lm-tabs__label",
                                children: tab.label
                            }, void 0, false, {
                                fileName: "[project]/src/components/primitives/Tabs.tsx",
                                lineNumber: 94,
                                columnNumber: 15
                            }, this)
                        ]
                    }, tab.value, true, {
                        fileName: "[project]/src/components/primitives/Tabs.tsx",
                        lineNumber: 77,
                        columnNumber: 13
                    }, this);
                }),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                    className: "lm-tabs__indicator",
                    style: indicator,
                    "aria-hidden": "true"
                }, void 0, false, {
                    fileName: "[project]/src/components/primitives/Tabs.tsx",
                    lineNumber: 98,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/primitives/Tabs.tsx",
            lineNumber: 67,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/primitives/Tabs.tsx",
        lineNumber: 66,
        columnNumber: 5
    }, this);
}
_s(Tabs, "Xt+iVdaZBxl4phTbAE/tLfmY+uw=");
_c = Tabs;
var _c;
__turbopack_context__.k.register(_c, "Tabs");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/primitives/Tooltip.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Tooltip",
    ()=>Tooltip
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
;
function Tooltip(param) {
    let { label = '', placement = 'top', children } = param;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: "lm-tooltip lm-tooltip--".concat(placement),
        children: [
            children,
            label && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "lm-tooltip__bubble",
                role: "tooltip",
                children: label
            }, void 0, false, {
                fileName: "[project]/src/components/primitives/Tooltip.tsx",
                lineNumber: 14,
                columnNumber: 9
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/primitives/Tooltip.tsx",
        lineNumber: 11,
        columnNumber: 5
    }, this);
}
_c = Tooltip;
var _c;
__turbopack_context__.k.register(_c, "Tooltip");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/primitives/index.ts [app-client] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/primitives/Button.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Chip$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/primitives/Chip.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Dialog$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/primitives/Dialog.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Drawer$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/primitives/Drawer.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Pill$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/primitives/Pill.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Skeleton$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/primitives/Skeleton.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Spinner$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/primitives/Spinner.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Tabs$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/primitives/Tabs.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Tooltip$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/primitives/Tooltip.tsx [app-client] (ecmascript)");
;
;
;
;
;
;
;
;
;
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/navigation/SiteHeader.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SiteHeader",
    ()=>SiteHeader
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/src/components/primitives/index.ts [app-client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Drawer$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/primitives/Drawer.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$CommandPaletteContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/context/CommandPaletteContext.tsx [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
;
;
const primaryNav = [
    {
        label: 'Home',
        path: '/',
        match: (p)=>p === '/',
        num: 1
    },
    {
        label: 'Movies',
        path: '/movies',
        match: (p)=>p === '/movies' || p.startsWith('/movie/'),
        num: 2
    },
    {
        label: 'Shows',
        path: '/tv-shows',
        match: (p)=>p === '/tv-shows' || p === '/tv' || p.startsWith('/tv-show/') || p.startsWith('/tv/'),
        num: 3
    },
    {
        label: 'Actors',
        path: '/actors',
        match: (p)=>p === '/actors' || p.startsWith('/actor/'),
        num: 4
    },
    {
        label: 'Watchlist',
        path: '/watchlist',
        match: (p)=>p === '/watchlist',
        num: 5
    }
];
function SiteHeader() {
    _s();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])() || '/';
    const { openPalette } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$CommandPaletteContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCommandPalette"])();
    const [scrolled, setScrolled] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [drawerOpen, setDrawerOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [modKey, setModKey] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('Ctrl+');
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "SiteHeader.useEffect": ()=>{
            if (typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform)) {
                setModKey('⌘');
            }
            const onScroll = {
                "SiteHeader.useEffect.onScroll": ()=>setScrolled(window.scrollY > 24)
            }["SiteHeader.useEffect.onScroll"];
            onScroll();
            window.addEventListener('scroll', onScroll, {
                passive: true
            });
            return ({
                "SiteHeader.useEffect": ()=>window.removeEventListener('scroll', onScroll)
            })["SiteHeader.useEffect"];
        }
    }["SiteHeader.useEffect"], []);
    const openFromDrawer = ()=>{
        setDrawerOpen(false);
        openPalette();
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
        className: "site-header ".concat(scrolled ? 'is-scrolled' : ''),
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "container-lm site-header__inner",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                        href: "/",
                        className: "site-header__logo",
                        "aria-label": "Moovie home",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "site-header__wordmark",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "site-header__name",
                                    children: "Moovie"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                    lineNumber: 67,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "site-header__kicker eyebrow",
                                    children: "A Cinema Periodical"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                    lineNumber: 68,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                            lineNumber: 66,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                        lineNumber: 65,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                        className: "site-header__nav",
                        "aria-label": "Primary",
                        children: primaryNav.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                href: item.path,
                                className: "site-header__link ".concat(item.match(pathname) ? 'is-active' : ''),
                                children: item.label
                            }, item.path, false, {
                                fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                lineNumber: 74,
                                columnNumber: 13
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                        lineNumber: 72,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "site-header__actions",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "site-header__search",
                                type: "button",
                                "aria-label": "Open search (⌘K)",
                                onClick: openPalette,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                        viewBox: "0 0 24 24",
                                        fill: "none",
                                        stroke: "currentColor",
                                        strokeWidth: "1.6",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                                cx: "11",
                                                cy: "11",
                                                r: "7"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                                lineNumber: 92,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                                d: "m21 21-4.3-4.3"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                                lineNumber: 93,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                        lineNumber: 91,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "site-header__search-label",
                                        children: "Search"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                        lineNumber: 95,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("kbd", {
                                        className: "site-header__search-kbd",
                                        children: [
                                            modKey,
                                            "K"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                        lineNumber: 96,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                lineNumber: 85,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                href: "/watchlist",
                                className: "site-header__icon-btn",
                                "aria-label": "Watchlist",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                    viewBox: "0 0 24 24",
                                    fill: "none",
                                    stroke: "currentColor",
                                    strokeWidth: "1.6",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                        d: "M19 21 12 16l-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                        lineNumber: 101,
                                        columnNumber: 15
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                    lineNumber: 100,
                                    columnNumber: 13
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                lineNumber: 99,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "site-header__icon-btn site-header__menu",
                                type: "button",
                                "aria-label": "Open menu",
                                onClick: ()=>setDrawerOpen(true),
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                    viewBox: "0 0 24 24",
                                    fill: "none",
                                    stroke: "currentColor",
                                    strokeWidth: "1.6",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                        d: "M4 7h16M4 12h16M4 17h16"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                        lineNumber: 112,
                                        columnNumber: 15
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                    lineNumber: 111,
                                    columnNumber: 13
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                lineNumber: 105,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                        lineNumber: 84,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                lineNumber: 64,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Drawer$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Drawer"], {
                open: drawerOpen,
                onClose: ()=>setDrawerOpen(false),
                side: "right",
                title: "Moovie",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                    className: "site-header__drawer-nav",
                    "aria-label": "Mobile",
                    children: [
                        primaryNav.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                href: item.path,
                                className: "site-header__drawer-link ".concat(item.match(pathname) ? 'is-active' : ''),
                                onClick: ()=>setDrawerOpen(false),
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "eyebrow site-header__drawer-num",
                                        children: [
                                            "0",
                                            item.num
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                        lineNumber: 127,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "site-header__drawer-label",
                                        children: item.label
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                        lineNumber: 128,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, item.path, true, {
                                fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                lineNumber: 121,
                                columnNumber: 13
                            }, this)),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            className: "site-header__drawer-link site-header__drawer-search",
                            onClick: openFromDrawer,
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "eyebrow site-header__drawer-num",
                                    children: "✦"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                    lineNumber: 137,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "site-header__drawer-label",
                                    children: "Search & Jump"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                                    lineNumber: 138,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                            lineNumber: 132,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                    lineNumber: 119,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/components/navigation/SiteHeader.tsx",
                lineNumber: 118,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/navigation/SiteHeader.tsx",
        lineNumber: 63,
        columnNumber: 5
    }, this);
}
_s(SiteHeader, "7TP5McuNOJxjNBBRylOOeEWWcDs=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$CommandPaletteContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCommandPalette"]
    ];
});
_c = SiteHeader;
var _c;
__turbopack_context__.k.register(_c, "SiteHeader");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/navigation/SiteFooter.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SiteFooter",
    ()=>SiteFooter
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
;
;
const columns = [
    {
        title: 'Browse',
        links: [
            {
                label: 'Home',
                href: '/'
            },
            {
                label: 'Movies',
                href: '/movies'
            },
            {
                label: 'TV Shows',
                href: '/tv-shows'
            },
            {
                label: 'Actors',
                href: '/actors'
            },
            {
                label: 'Watchlist',
                href: '/watchlist'
            }
        ]
    },
    {
        title: 'About',
        links: [
            {
                label: 'Search',
                href: '/search'
            },
            {
                label: 'TMDB',
                href: 'https://www.themoviedb.org/',
                external: true
            }
        ]
    }
];
function SiteFooter() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.toLocaleString('en-US', {
        month: 'long'
    });
    const volume = String(year - 2024 + 1).padStart(2, '0');
    const start = new Date(year, 0, 1);
    const diff = (now.getTime() - start.getTime()) / 86400000;
    const issue = String(Math.ceil((diff + start.getDay() + 1) / 7)).padStart(2, '0');
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("footer", {
        className: "site-footer",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "container-lm",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "site-footer__masthead",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "site-footer__logo",
                            "aria-hidden": "true",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "site-footer__wordmark",
                                children: "Moovie"
                            }, void 0, false, {
                                fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                lineNumber: 50,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                            lineNumber: 49,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "site-footer__issue",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "eyebrow",
                                    children: [
                                        "Vol. ",
                                        volume
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                    lineNumber: 54,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "site-footer__sep",
                                    "aria-hidden": "true",
                                    children: "·"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                    lineNumber: 55,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "eyebrow",
                                    children: [
                                        "Issue ",
                                        issue
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                    lineNumber: 56,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "site-footer__sep",
                                    "aria-hidden": "true",
                                    children: "·"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                    lineNumber: 57,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "eyebrow",
                                    children: [
                                        month,
                                        " ",
                                        year
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                    lineNumber: 58,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                            lineNumber: 53,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                    lineNumber: 48,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                    className: "site-footer__statement",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "site-footer__statement-lede",
                            children: "A cinema-first streaming journal"
                        }, void 0, false, {
                            fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                            lineNumber: 65,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "site-footer__statement-body",
                            children: [
                                "Curating films & shows with editorial intent —",
                                ' ',
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("em", {
                                    children: "brought to you from the stacks"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                    lineNumber: 68,
                                    columnNumber: 13
                                }, this),
                                "."
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                            lineNumber: 66,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                    lineNumber: 64,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("hr", {
                    className: "hairline site-footer__rule"
                }, void 0, false, {
                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                    lineNumber: 72,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "site-footer__cols",
                    children: [
                        columns.map((col)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                                className: "site-footer__col",
                                "aria-label": col.title,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                        className: "eyebrow site-footer__col-title",
                                        children: col.title
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                        lineNumber: 77,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                        className: "site-footer__list",
                                        children: col.links.map((link)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                children: link.external ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                                    href: link.href,
                                                    target: "_blank",
                                                    rel: "noopener noreferrer",
                                                    className: "site-footer__link",
                                                    children: link.label
                                                }, void 0, false, {
                                                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                                    lineNumber: 82,
                                                    columnNumber: 23
                                                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                                    href: link.href,
                                                    className: "site-footer__link",
                                                    children: link.label
                                                }, void 0, false, {
                                                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                                    lineNumber: 91,
                                                    columnNumber: 23
                                                }, this)
                                            }, link.label, false, {
                                                fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                                lineNumber: 80,
                                                columnNumber: 19
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                        lineNumber: 78,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, col.title, true, {
                                fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                lineNumber: 76,
                                columnNumber: 13
                            }, this)),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "site-footer__col site-footer__col--wide",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                    className: "eyebrow site-footer__col-title",
                                    children: "Colophon"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                    lineNumber: 102,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "site-footer__colophon",
                                    children: [
                                        "Metadata & artwork powered by",
                                        ' ',
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                            href: "https://www.themoviedb.org/",
                                            target: "_blank",
                                            rel: "noopener noreferrer",
                                            className: "site-footer__inline-link",
                                            children: "TMDB"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                            lineNumber: 105,
                                            columnNumber: 15
                                        }, this),
                                        ". This product uses the TMDB API but is not endorsed or certified by TMDB."
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                    lineNumber: 103,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "site-footer__colophon",
                                    children: "Streaming sources are provided by third-party embeds. Moovie does not host, upload, or store any video content."
                                }, void 0, false, {
                                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                                    lineNumber: 115,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                            lineNumber: 101,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                    lineNumber: 74,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("hr", {
                    className: "hairline site-footer__rule"
                }, void 0, false, {
                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                    lineNumber: 122,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "site-footer__meta",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "meta",
                        children: [
                            "© ",
                            year,
                            " Moovie"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                        lineNumber: 125,
                        columnNumber: 11
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/src/components/navigation/SiteFooter.tsx",
                    lineNumber: 124,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/navigation/SiteFooter.tsx",
            lineNumber: 47,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/navigation/SiteFooter.tsx",
        lineNumber: 46,
        columnNumber: 5
    }, this);
}
_c = SiteFooter;
var _c;
__turbopack_context__.k.register(_c, "SiteFooter");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/hero/TrailerControls.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "TrailerControls",
    ()=>TrailerControls
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
'use client';
;
function TrailerControls(param) {
    let { visible, paused, muted, onTogglePause, onToggleMute } = param;
    if (!visible) return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "trailer-ctrl",
        "aria-label": "Trailer controls",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                type: "button",
                className: "trailer-ctrl__btn",
                "aria-label": paused ? 'Play trailer' : 'Pause trailer',
                "aria-pressed": paused,
                onClick: onTogglePause,
                children: paused ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                    viewBox: "0 0 24 24",
                    width: "16",
                    height: "16",
                    "aria-hidden": "true",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                        fill: "currentColor",
                        d: "M8 5v14l11-7z"
                    }, void 0, false, {
                        fileName: "[project]/src/components/hero/TrailerControls.tsx",
                        lineNumber: 33,
                        columnNumber: 13
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/src/components/hero/TrailerControls.tsx",
                    lineNumber: 32,
                    columnNumber: 11
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                    viewBox: "0 0 24 24",
                    width: "16",
                    height: "16",
                    "aria-hidden": "true",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                        fill: "currentColor",
                        d: "M6 5h4v14H6zM14 5h4v14h-4z"
                    }, void 0, false, {
                        fileName: "[project]/src/components/hero/TrailerControls.tsx",
                        lineNumber: 37,
                        columnNumber: 13
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/src/components/hero/TrailerControls.tsx",
                    lineNumber: 36,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/components/hero/TrailerControls.tsx",
                lineNumber: 24,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                type: "button",
                className: "trailer-ctrl__btn",
                "aria-label": muted ? 'Unmute trailer' : 'Mute trailer',
                "aria-pressed": !muted,
                onClick: onToggleMute,
                children: muted ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                    viewBox: "0 0 24 24",
                    width: "16",
                    height: "16",
                    "aria-hidden": "true",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: "1.6",
                    strokeLinecap: "round",
                    strokeLinejoin: "round",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                            d: "M11 5L6 9H2v6h4l5 4z",
                            fill: "currentColor",
                            stroke: "none"
                        }, void 0, false, {
                            fileName: "[project]/src/components/hero/TrailerControls.tsx",
                            lineNumber: 61,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                            d: "m22 9-6 6M16 9l6 6"
                        }, void 0, false, {
                            fileName: "[project]/src/components/hero/TrailerControls.tsx",
                            lineNumber: 62,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/hero/TrailerControls.tsx",
                    lineNumber: 50,
                    columnNumber: 11
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                    viewBox: "0 0 24 24",
                    width: "16",
                    height: "16",
                    "aria-hidden": "true",
                    fill: "none",
                    stroke: "currentColor",
                    strokeWidth: "1.6",
                    strokeLinecap: "round",
                    strokeLinejoin: "round",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                            d: "M11 5L6 9H2v6h4l5 4z",
                            fill: "currentColor",
                            stroke: "none"
                        }, void 0, false, {
                            fileName: "[project]/src/components/hero/TrailerControls.tsx",
                            lineNumber: 76,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                            d: "M15.54 8.46a5 5 0 010 7.07"
                        }, void 0, false, {
                            fileName: "[project]/src/components/hero/TrailerControls.tsx",
                            lineNumber: 77,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                            d: "M19.07 4.93a10 10 0 010 14.14"
                        }, void 0, false, {
                            fileName: "[project]/src/components/hero/TrailerControls.tsx",
                            lineNumber: 78,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/hero/TrailerControls.tsx",
                    lineNumber: 65,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/components/hero/TrailerControls.tsx",
                lineNumber: 42,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/hero/TrailerControls.tsx",
        lineNumber: 23,
        columnNumber: 5
    }, this);
}
_c = TrailerControls;
var _c;
__turbopack_context__.k.register(_c, "TrailerControls");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/hero/TrailerIframe.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "TrailerIframe",
    ()=>TrailerIframe
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
'use client';
;
function TrailerIframe(param) {
    let { iframeRef, src, visible, live, onLoad } = param;
    if (!visible || !src) return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("iframe", {
        ref: iframeRef,
        className: "trailer-iframe ".concat(live ? 'is-live' : ''),
        src: src,
        title: "Trailer",
        frameBorder: "0",
        allow: "autoplay; encrypted-media; picture-in-picture",
        allowFullScreen: true,
        "aria-hidden": "true",
        onLoad: onLoad
    }, void 0, false, {
        fileName: "[project]/src/components/hero/TrailerIframe.tsx",
        lineNumber: 23,
        columnNumber: 5
    }, this);
}
_c = TrailerIframe;
var _c;
__turbopack_context__.k.register(_c, "TrailerIframe");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/tmdb.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "tmdbClient",
    ()=>tmdbClient
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$axios$2f$lib$2f$axios$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/axios/lib/axios.js [app-client] (ecmascript)");
;
const BASE_URL = ("TURBOPACK compile-time value", "https://api.themoviedb.org/") || 'https://api.themoviedb.org/';
const API_KEY = ("TURBOPACK compile-time value", "dfa4c2c7c1de1005adee824dc5593672") || '';
const tmdbClient = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$axios$2f$lib$2f$axios$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].create({
    baseURL: BASE_URL,
    params: {
        api_key: API_KEY
    },
    headers: {
        'Content-Type': 'application/json'
    }
});
const __TURBOPACK__default__export__ = tmdbClient;
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/genres.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "genreName",
    ()=>genreName,
    "genreNames",
    ()=>genreNames,
    "getGenres",
    ()=>getGenres,
    "primeGenres",
    ()=>primeGenres
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tmdb.ts [app-client] (ecmascript)");
;
const STORE_KEY = (t)=>"genres-cache-".concat(t);
_c = STORE_KEY;
const map = new Map();
let primePromise = null;
const readCache = (t)=>{
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    try {
        const raw = window.localStorage.getItem(STORE_KEY(t));
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
};
const writeCache = (t, data)=>{
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    try {
        window.localStorage.setItem(STORE_KEY(t), JSON.stringify(data));
    } catch (e) {
    // ignore quota errors
    }
};
const fetchType = async (t)=>{
    var _res_data;
    const cached = readCache(t);
    if (cached && cached.length) {
        map.set(t, cached);
        return cached;
    }
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/genre/".concat(t, "/list"));
    const genres = ((_res_data = res.data) === null || _res_data === void 0 ? void 0 : _res_data.genres) || [];
    writeCache(t, genres);
    map.set(t, genres);
    return genres;
};
const primeGenres = ()=>{
    if (primePromise) return primePromise;
    primePromise = (async ()=>{
        await Promise.all([
            fetchType('movie'),
            fetchType('tv')
        ]);
    })();
    return primePromise;
};
const getGenres = (type)=>{
    const dict = map.get(type);
    if (dict === null || dict === void 0 ? void 0 : dict.length) return Promise.resolve(dict);
    return fetchType(type);
};
const genreNames = function(ids) {
    let type = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 'movie', max = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : 3;
    const dict = map.get(type);
    if (!dict || !(ids === null || ids === void 0 ? void 0 : ids.length)) return [];
    const names = [];
    for (const g of dict){
        if (ids.includes(g.id)) {
            names.push(g.name);
            if (names.length >= max) break;
        }
    }
    return names;
};
const genreName = function(id) {
    let type = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 'movie';
    var _dict_find;
    const dict = map.get(type);
    var _dict_find_name;
    return (_dict_find_name = dict === null || dict === void 0 ? void 0 : (_dict_find = dict.find((g)=>g.id === id)) === null || _dict_find === void 0 ? void 0 : _dict_find.name) !== null && _dict_find_name !== void 0 ? _dict_find_name : null;
};
var _c;
__turbopack_context__.k.register(_c, "STORE_KEY");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/image.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "EMPTY_ACTOR_IMAGE",
    ()=>EMPTY_ACTOR_IMAGE,
    "EMPTY_MOVIE_IMAGE",
    ()=>EMPTY_MOVIE_IMAGE,
    "getMovieImageUrl",
    ()=>getMovieImageUrl,
    "getWebImage",
    ()=>getWebImage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
const IMAGE_BASE_URL = ("TURBOPACK compile-time value", "https://image.tmdb.org/t/p/") || 'https://image.tmdb.org/t/p/';
const EMPTY_MOVIE_IMAGE = '/images/empty-movie-state.png';
const EMPTY_ACTOR_IMAGE = '/images/empty-actor-state.png';
const selectSize = (size)=>{
    const sizeOptions = {
        small: 'w300',
        medium: 'w500',
        large: 'w780'
    };
    return sizeOptions[size] || sizeOptions.medium;
};
const getWebImage = function(url) {
    let size = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 'medium';
    const imgSize = selectSize(size);
    return "".concat(IMAGE_BASE_URL).concat(imgSize, "/").concat(url);
};
const getMovieImageUrl = (data)=>{
    const backdrop = data.backdrop_path === null ? EMPTY_MOVIE_IMAGE : "".concat(IMAGE_BASE_URL, "w1280").concat(data.backdrop_path);
    const poster = data.poster_path === null ? EMPTY_MOVIE_IMAGE : "".concat(IMAGE_BASE_URL, "w780").concat(data.poster_path);
    return {
        backdrop,
        poster
    };
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/ambientColor.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AMBIENT_FALLBACK",
    ()=>AMBIENT_FALLBACK,
    "extractAmbientColor",
    ()=>extractAmbientColor
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$image$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/image.ts [app-client] (ecmascript)");
;
const AMBIENT_FALLBACK = '255, 90, 31';
const CACHE_PREFIX = 'lm:ambient:';
const memoryCache = new Map();
const readSession = (key)=>{
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    try {
        return window.sessionStorage.getItem(CACHE_PREFIX + key);
    } catch (e) {
        return null;
    }
};
const writeSession = (key, value)=>{
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    try {
        window.sessionStorage.setItem(CACHE_PREFIX + key, value);
    } catch (e) {
    // ignore quota errors
    }
};
const sampleImage = (img)=>{
    const W = 32;
    const H = 32;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d', {
        willReadFrequently: true
    });
    if (!ctx) return AMBIENT_FALLBACK;
    ctx.drawImage(img, 0, 0, W, H);
    let data;
    try {
        data = ctx.getImageData(0, 0, W, H).data;
    } catch (e) {
        return AMBIENT_FALLBACK;
    }
    let r = 0;
    let g = 0;
    let b = 0;
    let weightSum = 0;
    for(let i = 0; i < data.length; i += 4){
        const R = data[i];
        const G = data[i + 1];
        const B = data[i + 2];
        const A = data[i + 3];
        if (A < 200) continue;
        const max = Math.max(R, G, B);
        const min = Math.min(R, G, B);
        const v = max / 255;
        if (v < 0.18 || v > 0.95) continue;
        const sat = max === 0 ? 0 : (max - min) / max;
        if (sat < 0.18) continue;
        const weight = sat * sat * v;
        r += R * weight;
        g += G * weight;
        b += B * weight;
        weightSum += weight;
    }
    if (weightSum === 0) {
        for(let i = 0; i < data.length; i += 4){
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            weightSum += 1;
        }
    }
    if (weightSum === 0) return AMBIENT_FALLBACK;
    return "".concat(Math.round(r / weightSum), ", ").concat(Math.round(g / weightSum), ", ").concat(Math.round(b / weightSum));
};
const extractAmbientColor = (path)=>{
    if (!path || "object" === 'undefined') return Promise.resolve(AMBIENT_FALLBACK);
    const cached = memoryCache.get(path);
    if (cached) return Promise.resolve(cached);
    const stored = readSession(path);
    if (stored) {
        memoryCache.set(path, stored);
        return Promise.resolve(stored);
    }
    return new Promise((resolve)=>{
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.decoding = 'async';
        img.onload = ()=>{
            const value = sampleImage(img);
            memoryCache.set(path, value);
            writeSession(path, value);
            resolve(value);
        };
        img.onerror = ()=>{
            memoryCache.set(path, AMBIENT_FALLBACK);
            resolve(AMBIENT_FALLBACK);
        };
        img.src = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$image$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getWebImage"])(path, 'small');
    });
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/hooks/useAmbientColor.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "useAmbientColor",
    ()=>useAmbientColor
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$ambientColor$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/ambientColor.ts [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
'use client';
;
;
function useAmbientColor(path, targetRef) {
    _s();
    const [ambient, setAmbient] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$ambientColor$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["AMBIENT_FALLBACK"]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useAmbientColor.useEffect": ()=>{
            let active = true;
            const apply = {
                "useAmbientColor.useEffect.apply": (value)=>{
                    if (!active) return;
                    setAmbient(value);
                    var _targetRef_current;
                    const el = (_targetRef_current = targetRef === null || targetRef === void 0 ? void 0 : targetRef.current) !== null && _targetRef_current !== void 0 ? _targetRef_current : document.documentElement;
                    el.style.setProperty('--ambient', value);
                }
            }["useAmbientColor.useEffect.apply"];
            if (!path) {
                apply(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$ambientColor$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["AMBIENT_FALLBACK"]);
                return;
            }
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$ambientColor$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["extractAmbientColor"])(path).then(apply);
            return ({
                "useAmbientColor.useEffect": ()=>{
                    active = false;
                }
            })["useAmbientColor.useEffect"];
        }
    }["useAmbientColor.useEffect"], [
        path,
        targetRef
    ]);
    return ambient;
}
_s(useAmbientColor, "u3PRPKX8ZJOZ/sI8ek6AT2YL2MU=");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/trailer.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "buildTrailerEmbed",
    ()=>buildTrailerEmbed,
    "fetchTrailerKey",
    ()=>fetchTrailerKey,
    "fetchTrailerVideos",
    ()=>fetchTrailerVideos
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tmdb.ts [app-client] (ecmascript)");
;
const listCache = new Map();
const TYPE_PRIORITY = {
    Trailer: 0,
    Teaser: 1,
    Clip: 2,
    Featurette: 3,
    'Behind the Scenes': 4,
    Opening_Credits: 5
};
const ALLOWED_TYPES = new Set(Object.keys(TYPE_PRIORITY));
const sortVideos = (videos)=>{
    return videos.filter((v)=>v.site === 'YouTube' && ALLOWED_TYPES.has(v.type)).map((v)=>({
            id: v.id,
            key: v.key,
            name: v.name,
            type: v.type,
            site: v.site,
            size: v.size,
            official: !!v.official
        })).sort((a, b)=>{
        const aO = a.official ? 0 : 1;
        const bO = b.official ? 0 : 1;
        if (aO !== bO) return aO - bO;
        var _TYPE_PRIORITY_a_type;
        const aT = (_TYPE_PRIORITY_a_type = TYPE_PRIORITY[a.type]) !== null && _TYPE_PRIORITY_a_type !== void 0 ? _TYPE_PRIORITY_a_type : 99;
        var _TYPE_PRIORITY_b_type;
        const bT = (_TYPE_PRIORITY_b_type = TYPE_PRIORITY[b.type]) !== null && _TYPE_PRIORITY_b_type !== void 0 ? _TYPE_PRIORITY_b_type : 99;
        if (aT !== bT) return aT - bT;
        var _b_size, _a_size;
        return ((_b_size = b.size) !== null && _b_size !== void 0 ? _b_size : 0) - ((_a_size = a.size) !== null && _a_size !== void 0 ? _a_size : 0);
    });
};
const fetchTrailerVideos = async (id, type)=>{
    const cacheKey = "".concat(type, "-").concat(id);
    if (listCache.has(cacheKey)) return listCache.get(cacheKey);
    try {
        var _res_data;
        const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/".concat(type, "/").concat(id, "/videos?language=en-US"));
        var _res_data_results;
        const results = (_res_data_results = (_res_data = res.data) === null || _res_data === void 0 ? void 0 : _res_data.results) !== null && _res_data_results !== void 0 ? _res_data_results : [];
        const sorted = sortVideos(results);
        listCache.set(cacheKey, sorted);
        return sorted;
    } catch (e) {
        listCache.set(cacheKey, []);
        return [];
    }
};
const fetchTrailerKey = async (id, type)=>{
    var _list_;
    const list = await fetchTrailerVideos(id, type);
    var _list__key;
    return (_list__key = (_list_ = list[0]) === null || _list_ === void 0 ? void 0 : _list_.key) !== null && _list__key !== void 0 ? _list__key : null;
};
const buildTrailerEmbed = function(key) {
    let opts = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
    const { muted = true, autoplay = true, controls = false, loop = true, jsApi = false, origin } = opts;
    const params = {
        autoplay: autoplay ? '1' : '0',
        mute: muted ? '1' : '0',
        controls: controls ? '1' : '0',
        modestbranding: '1',
        rel: '0',
        playsinline: '1',
        loop: loop ? '1' : '0',
        iv_load_policy: '3',
        disablekb: '1',
        cc_load_policy: '0',
        fs: '0'
    };
    if (loop) params.playlist = key;
    if (jsApi) params.enablejsapi = '1';
    if (origin) params.origin = origin;
    const search = new URLSearchParams(params).toString();
    return "https://www.youtube-nocookie.com/embed/".concat(key, "?").concat(search);
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/hooks/useTrailerEmbed.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "useTrailerEmbed",
    ()=>useTrailerEmbed
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$trailer$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/trailer.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$storage$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/storage.ts [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
function useTrailerEmbed(param) {
    let { id, type, rootRef, dwellMs = 2000, blockTimeoutMs = 6000 } = param;
    _s();
    const iframeRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const [trailerKey, setTrailerKey] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [trailerActive, setTrailerActive] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [trailerLive, setTrailerLive] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [trailerBlocked, setTrailerBlocked] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [userPaused, setUserPaused] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [userMuted, setUserMuted] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(true);
    const [offscreen, setOffscreen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useTrailerEmbed.useEffect": ()=>{
            setUserMuted((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$storage$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["readStorage"])('lm:trailer:muted', true));
        }
    }["useTrailerEmbed.useEffect"], []);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useTrailerEmbed.useEffect": ()=>{
            let active = true;
            setTrailerActive(false);
            setTrailerLive(false);
            setTrailerBlocked(false);
            setTrailerKey(null);
            setUserPaused(false);
            if ("object" !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                return;
            }
            const timer = window.setTimeout({
                "useTrailerEmbed.useEffect.timer": async ()=>{
                    const key = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$trailer$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fetchTrailerKey"])(id, type);
                    if (!active || !key) return;
                    setTrailerKey(key);
                    setTrailerActive(true);
                }
            }["useTrailerEmbed.useEffect.timer"], dwellMs);
            return ({
                "useTrailerEmbed.useEffect": ()=>{
                    active = false;
                    window.clearTimeout(timer);
                }
            })["useTrailerEmbed.useEffect"];
        }
    }["useTrailerEmbed.useEffect"], [
        id,
        type,
        dwellMs
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useTrailerEmbed.useEffect": ()=>{
            if (!trailerActive || trailerLive) return;
            const t = window.setTimeout({
                "useTrailerEmbed.useEffect.t": ()=>setTrailerBlocked(true)
            }["useTrailerEmbed.useEffect.t"], blockTimeoutMs);
            return ({
                "useTrailerEmbed.useEffect": ()=>window.clearTimeout(t)
            })["useTrailerEmbed.useEffect"];
        }
    }["useTrailerEmbed.useEffect"], [
        trailerActive,
        trailerLive,
        blockTimeoutMs
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useTrailerEmbed.useEffect": ()=>{
            const el = rootRef === null || rootRef === void 0 ? void 0 : rootRef.current;
            if (!el || typeof IntersectionObserver === 'undefined') return;
            const observer = new IntersectionObserver({
                "useTrailerEmbed.useEffect": (entries)=>{
                    for (const entry of entries){
                        setOffscreen(!entry.isIntersecting);
                    }
                }
            }["useTrailerEmbed.useEffect"], {
                threshold: 0.1
            });
            observer.observe(el);
            return ({
                "useTrailerEmbed.useEffect": ()=>observer.disconnect()
            })["useTrailerEmbed.useEffect"];
        }
    }["useTrailerEmbed.useEffect"], [
        rootRef
    ]);
    const postCommand = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "useTrailerEmbed.useCallback[postCommand]": (func)=>{
            var _iframeRef_current;
            const win = (_iframeRef_current = iframeRef.current) === null || _iframeRef_current === void 0 ? void 0 : _iframeRef_current.contentWindow;
            if (!win) return;
            win.postMessage(JSON.stringify({
                event: 'command',
                func,
                args: []
            }), '*');
        }
    }["useTrailerEmbed.useCallback[postCommand]"], []);
    const togglePause = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "useTrailerEmbed.useCallback[togglePause]": ()=>{
            setUserPaused({
                "useTrailerEmbed.useCallback[togglePause]": (p)=>{
                    const next = !p;
                    postCommand(next ? 'pauseVideo' : 'playVideo');
                    return next;
                }
            }["useTrailerEmbed.useCallback[togglePause]"]);
        }
    }["useTrailerEmbed.useCallback[togglePause]"], [
        postCommand
    ]);
    const toggleMute = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "useTrailerEmbed.useCallback[toggleMute]": ()=>{
            setUserMuted({
                "useTrailerEmbed.useCallback[toggleMute]": (m)=>{
                    const next = !m;
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$storage$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["writeStorage"])('lm:trailer:muted', next);
                    postCommand(next ? 'mute' : 'unMute');
                    return next;
                }
            }["useTrailerEmbed.useCallback[toggleMute]"]);
        }
    }["useTrailerEmbed.useCallback[toggleMute]"], [
        postCommand
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useTrailerEmbed.useEffect": ()=>{
            if (!trailerLive) return;
            if (offscreen || userPaused) postCommand('pauseVideo');
            else postCommand('playVideo');
        }
    }["useTrailerEmbed.useEffect"], [
        offscreen,
        userPaused,
        trailerLive,
        postCommand
    ]);
    const onIframeLoad = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "useTrailerEmbed.useCallback[onIframeLoad]": ()=>{
            setTrailerLive(true);
            if (!userMuted) postCommand('unMute');
        }
    }["useTrailerEmbed.useCallback[onIframeLoad]"], [
        userMuted,
        postCommand
    ]);
    const embedOrigin = ("TURBOPACK compile-time truthy", 1) ? window.location.origin : "TURBOPACK unreachable";
    const trailerSrc = trailerKey ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$trailer$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["buildTrailerEmbed"])(trailerKey, {
        muted: true,
        autoplay: true,
        controls: false,
        loop: true,
        jsApi: true,
        origin: embedOrigin
    }) : '';
    return {
        iframeRef,
        trailerSrc,
        trailerVisible: trailerActive && !trailerBlocked,
        trailerLive,
        userPaused,
        userMuted,
        togglePause,
        toggleMute,
        onIframeLoad
    };
}
_s(useTrailerEmbed, "CbxCYoc+fxWeKd6cuCzMgAF1cmY=");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/hero/BillboardHero.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "BillboardHero",
    ()=>BillboardHero
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/src/components/primitives/index.ts [app-client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/primitives/Button.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$hero$2f$TrailerControls$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/hero/TrailerControls.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$hero$2f$TrailerIframe$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/hero/TrailerIframe.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$genres$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/genres.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$WatchlistContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/context/WatchlistContext.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useAmbientColor$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/hooks/useAmbientColor.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useTrailerEmbed$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/hooks/useTrailerEmbed.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
;
;
;
;
;
const IMAGE_BASE = ("TURBOPACK compile-time value", "https://image.tmdb.org/t/p/") || 'https://image.tmdb.org/t/p/';
function BillboardHero(param) {
    let { id, type = 'movie', title, tagline = '', overview = '', backdropPath = null, posterPath = null, rating = 0, releaseDate = '', genreIds = [], adult = false, eyebrow = 'Now Screening', playRoute, detailRoute } = param;
    _s();
    const rootRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const { isInWatchlist, toggleWatchlistItem } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$WatchlistContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useWatchlist"])();
    const [genresReady, setGenresReady] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useAmbientColor$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAmbientColor"])(backdropPath || posterPath, rootRef);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BillboardHero.useEffect": ()=>{
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$genres$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["primeGenres"])().then({
                "BillboardHero.useEffect": ()=>setGenresReady(true)
            }["BillboardHero.useEffect"]);
        }
    }["BillboardHero.useEffect"], []);
    const { iframeRef, trailerSrc, trailerVisible, trailerLive, userPaused, userMuted, togglePause, toggleMute, onIframeLoad } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useTrailerEmbed$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useTrailerEmbed"])({
        id,
        type,
        rootRef
    });
    const backdropUrl = backdropPath ? "".concat(IMAGE_BASE, "w1280").concat(backdropPath) : '';
    const backdropSrcset = backdropPath ? "".concat(IMAGE_BASE, "w780").concat(backdropPath, " 780w, ").concat(IMAGE_BASE, "w1280").concat(backdropPath, " 1280w, ").concat(IMAGE_BASE, "original").concat(backdropPath, " 1920w") : undefined;
    const year = releaseDate ? new Date(releaseDate).getFullYear() : null;
    const ratingLabel = rating > 0 ? rating.toFixed(1) : null;
    const resolvedGenres = genresReady ? genreIds.slice(0, 3).map((gid)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$genres$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["genreName"])(gid, type)).filter((g)=>Boolean(g)) : [];
    const truncatedOverview = overview.length > 220 ? "".concat(overview.slice(0, 217).trim(), "…") : overview;
    const resolvedPlayRoute = playRoute || (type === 'tv' ? "/stream/tv-show/".concat(id, "/season/1/episode/1") : "/stream/movie/".concat(id));
    const resolvedDetailRoute = detailRoute || (type === 'tv' ? "/tv-show/".concat(id) : "/movie/".concat(id));
    const inList = isInWatchlist(id, type);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        ref: rootRef,
        className: "billboard ".concat(trailerLive ? 'trailer-playing' : ''),
        "aria-label": "Featured title",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "billboard__stage",
                children: [
                    backdropUrl ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                        className: "billboard__backdrop",
                        src: backdropUrl,
                        srcSet: backdropSrcset,
                        sizes: "max(100vw, 142vh)",
                        alt: title,
                        fetchPriority: "high",
                        decoding: "async"
                    }, void 0, false, {
                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                        lineNumber: 102,
                        columnNumber: 11
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "billboard__backdrop billboard__backdrop--placeholder",
                        "aria-hidden": "true"
                    }, void 0, false, {
                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                        lineNumber: 112,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$hero$2f$TrailerIframe$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TrailerIframe"], {
                        iframeRef: iframeRef,
                        src: trailerSrc,
                        visible: trailerVisible,
                        live: trailerLive,
                        onLoad: onIframeLoad
                    }, void 0, false, {
                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                        lineNumber: 115,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "billboard__scrim",
                        "aria-hidden": "true"
                    }, void 0, false, {
                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                        lineNumber: 123,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "billboard__bloom",
                        "aria-hidden": "true"
                    }, void 0, false, {
                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                        lineNumber: 124,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "billboard__grain grain",
                        "aria-hidden": "true"
                    }, void 0, false, {
                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                        lineNumber: 125,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/hero/BillboardHero.tsx",
                lineNumber: 100,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$hero$2f$TrailerControls$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TrailerControls"], {
                visible: trailerLive,
                paused: userPaused,
                muted: userMuted,
                onTogglePause: togglePause,
                onToggleMute: toggleMute
            }, void 0, false, {
                fileName: "[project]/src/components/hero/BillboardHero.tsx",
                lineNumber: 128,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "container-lm billboard__content",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "eyebrow billboard__eyebrow",
                        children: eyebrow
                    }, void 0, false, {
                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                        lineNumber: 137,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                        className: "billboard__title display",
                        "data-reveal": "",
                        children: title
                    }, void 0, false, {
                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                        lineNumber: 138,
                        columnNumber: 9
                    }, this),
                    tagline && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "billboard__tagline",
                        children: tagline
                    }, void 0, false, {
                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                        lineNumber: 141,
                        columnNumber: 21
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                        className: "billboard__meta meta",
                        children: [
                            year && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: year
                            }, void 0, false, {
                                fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                lineNumber: 144,
                                columnNumber: 20
                            }, this),
                            ratingLabel && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                className: "billboard__rating",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                        viewBox: "0 0 24 24",
                                        width: "12",
                                        height: "12",
                                        "aria-hidden": "true",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                            fill: "currentColor",
                                            d: "M12 2l2.9 6.88L22 9.82l-5.34 4.94L18.18 22 12 18.27 5.82 22l1.52-7.24L2 9.82l7.1-.94z"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                            lineNumber: 148,
                                            columnNumber: 17
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                        lineNumber: 147,
                                        columnNumber: 15
                                    }, this),
                                    ratingLabel
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                lineNumber: 146,
                                columnNumber: 13
                            }, this),
                            resolvedGenres.map((g)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                    children: g
                                }, g, false, {
                                    fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                    lineNumber: 157,
                                    columnNumber: 13
                                }, this)),
                            adult && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                className: "billboard__cert",
                                children: "18+"
                            }, void 0, false, {
                                fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                lineNumber: 159,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                        lineNumber: 143,
                        columnNumber: 9
                    }, this),
                    overview && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "billboard__overview",
                        children: truncatedOverview
                    }, void 0, false, {
                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                        lineNumber: 162,
                        columnNumber: 22
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "billboard__actions",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                                variant: "primary",
                                size: "lg",
                                to: resolvedPlayRoute,
                                "aria-label": "Play",
                                leading: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                    viewBox: "0 0 24 24",
                                    width: "18",
                                    height: "18",
                                    "aria-hidden": "true",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                        fill: "currentColor",
                                        d: "M8 5v14l11-7z"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                        lineNumber: 172,
                                        columnNumber: 17
                                    }, void 0)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                    lineNumber: 171,
                                    columnNumber: 15
                                }, void 0),
                                children: "Play"
                            }, void 0, false, {
                                fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                lineNumber: 165,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                                variant: "outline",
                                size: "lg",
                                "aria-pressed": inList,
                                onClick: ()=>toggleWatchlistItem({
                                        id,
                                        title,
                                        image: posterPath,
                                        rating,
                                        categories: genreIds,
                                        adult,
                                        type
                                    }),
                                leading: inList ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                    viewBox: "0 0 24 24",
                                    width: "16",
                                    height: "16",
                                    "aria-hidden": "true",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                        fill: "currentColor",
                                        d: "M5 5h14v16l-7-4-7 4z"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                        lineNumber: 197,
                                        columnNumber: 19
                                    }, void 0)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                    lineNumber: 196,
                                    columnNumber: 17
                                }, void 0) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                    viewBox: "0 0 24 24",
                                    width: "16",
                                    height: "16",
                                    "aria-hidden": "true",
                                    fill: "none",
                                    stroke: "currentColor",
                                    strokeWidth: "1.8",
                                    strokeLinecap: "round",
                                    strokeLinejoin: "round",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                        d: "M5 5h14v16l-7-4-7 4z"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                        lineNumber: 211,
                                        columnNumber: 19
                                    }, void 0)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                    lineNumber: 200,
                                    columnNumber: 17
                                }, void 0),
                                children: inList ? 'On your list' : 'Watchlist'
                            }, void 0, false, {
                                fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                lineNumber: 179,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                                variant: "ghost",
                                size: "lg",
                                to: resolvedDetailRoute,
                                "aria-label": "More info",
                                children: "More info"
                            }, void 0, false, {
                                fileName: "[project]/src/components/hero/BillboardHero.tsx",
                                lineNumber: 219,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/hero/BillboardHero.tsx",
                        lineNumber: 164,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/hero/BillboardHero.tsx",
                lineNumber: 136,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/hero/BillboardHero.tsx",
        lineNumber: 95,
        columnNumber: 5
    }, this);
}
_s(BillboardHero, "Wwxrr68LijI8y+5szQLkZOrz568=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$WatchlistContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useWatchlist"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useAmbientColor$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAmbientColor"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useTrailerEmbed$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useTrailerEmbed"]
    ];
});
_c = BillboardHero;
var _c;
__turbopack_context__.k.register(_c, "BillboardHero");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/hero/SpotlightModule.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SpotlightModule",
    ()=>SpotlightModule
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/src/components/primitives/index.ts [app-client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/primitives/Button.tsx [app-client] (ecmascript)");
;
;
;
const IMAGE_BASE = ("TURBOPACK compile-time value", "https://image.tmdb.org/t/p/") || 'https://image.tmdb.org/t/p/';
function SpotlightModule(param) {
    let { id, type = 'movie', title, titleLead = '', titleAccent = '', eyebrow = 'The Feature', overview = '', pullQuote = '', attribution = '', backdropPath = null, posterPath = null, rating = 0, releaseDate = '', runtime = '' } = param;
    const path = backdropPath || posterPath;
    const artUrl = path ? "".concat(IMAGE_BASE).concat(backdropPath ? 'w1280' : 'w780').concat(path) : '';
    const year = releaseDate ? new Date(releaseDate).getFullYear() : null;
    const ratingLabel = rating > 0 ? rating.toFixed(1) : null;
    const truncatedOverview = overview.length > 260 ? "".concat(overview.slice(0, 257).trim(), "…") : overview;
    const detailRoute = type === 'tv' ? "/tv-show/".concat(id) : "/movie/".concat(id);
    const playRoute = type === 'tv' ? "/stream/tv-show/".concat(id, "/season/1/episode/1") : "/stream/movie/".concat(id);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "spotlight",
        "aria-label": "Spotlight: ".concat(title),
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "spotlight__bloom",
                "aria-hidden": "true"
            }, void 0, false, {
                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                lineNumber: 52,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("hr", {
                className: "spotlight__rule spotlight__rule--top",
                "aria-hidden": "true"
            }, void 0, false, {
                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                lineNumber: 53,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "container-lm spotlight__grid",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                        href: detailRoute,
                        className: "spotlight__art",
                        "aria-label": "Open ".concat(title),
                        children: [
                            artUrl ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                src: artUrl,
                                alt: title,
                                loading: "lazy",
                                decoding: "async"
                            }, void 0, false, {
                                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                lineNumber: 58,
                                columnNumber: 13
                            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "spotlight__art-placeholder",
                                "aria-hidden": "true",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    children: ((title === null || title === void 0 ? void 0 : title[0]) || '·').toUpperCase()
                                }, void 0, false, {
                                    fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                    lineNumber: 61,
                                    columnNumber: 15
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                lineNumber: 60,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "spotlight__art-scrim",
                                "aria-hidden": "true"
                            }, void 0, false, {
                                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                lineNumber: 64,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "spotlight__art-frame",
                                "aria-hidden": "true"
                            }, void 0, false, {
                                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                lineNumber: 65,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                        lineNumber: 56,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "spotlight__body",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "eyebrow spotlight__eyebrow",
                                children: eyebrow
                            }, void 0, false, {
                                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                lineNumber: 69,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                className: "spotlight__title display",
                                children: [
                                    titleLead && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: [
                                            titleLead,
                                            " "
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                        lineNumber: 71,
                                        columnNumber: 27
                                    }, this),
                                    titleAccent ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("em", {
                                        children: titleAccent
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                        lineNumber: 72,
                                        columnNumber: 28
                                    }, this) : !titleLead ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: title
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                        lineNumber: 72,
                                        columnNumber: 66
                                    }, this) : null
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                lineNumber: 70,
                                columnNumber: 11
                            }, this),
                            pullQuote ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("blockquote", {
                                className: "spotlight__quote pull-quote",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "spotlight__quote-mark",
                                                "aria-hidden": "true",
                                                children: "“"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                                lineNumber: 78,
                                                columnNumber: 17
                                            }, this),
                                            pullQuote,
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "spotlight__quote-mark",
                                                "aria-hidden": "true",
                                                children: "”"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                                lineNumber: 80,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                        lineNumber: 77,
                                        columnNumber: 15
                                    }, this),
                                    attribution && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("footer", {
                                        className: "meta",
                                        children: attribution
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                        lineNumber: 82,
                                        columnNumber: 31
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                lineNumber: 76,
                                columnNumber: 13
                            }, this) : overview ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "spotlight__overview",
                                children: truncatedOverview
                            }, void 0, false, {
                                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                lineNumber: 85,
                                columnNumber: 13
                            }, this) : null,
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                className: "spotlight__meta meta",
                                children: [
                                    year && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                        children: year
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                        lineNumber: 89,
                                        columnNumber: 22
                                    }, this),
                                    runtime && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                        children: runtime
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                        lineNumber: 90,
                                        columnNumber: 25
                                    }, this),
                                    ratingLabel && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                        className: "spotlight__rating",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                                viewBox: "0 0 24 24",
                                                width: "11",
                                                height: "11",
                                                "aria-hidden": "true",
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                                    fill: "currentColor",
                                                    d: "M12 2l2.9 6.88L22 9.82l-5.34 4.94L18.18 22 12 18.27 5.82 22l1.52-7.24L2 9.82l7.1-.94z"
                                                }, void 0, false, {
                                                    fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                                    lineNumber: 94,
                                                    columnNumber: 19
                                                }, this)
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                                lineNumber: 93,
                                                columnNumber: 17
                                            }, this),
                                            ratingLabel
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                        lineNumber: 92,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                lineNumber: 88,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "spotlight__actions",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                                        variant: "primary",
                                        to: playRoute,
                                        "aria-label": "Play",
                                        leading: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                            viewBox: "0 0 24 24",
                                            width: "16",
                                            height: "16",
                                            "aria-hidden": "true",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                                fill: "currentColor",
                                                d: "M8 5v14l11-7z"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                                lineNumber: 111,
                                                columnNumber: 19
                                            }, void 0)
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                            lineNumber: 110,
                                            columnNumber: 17
                                        }, void 0),
                                        children: "Play"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                        lineNumber: 105,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                                        variant: "ghost",
                                        to: detailRoute,
                                        children: "Read the feature"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                        lineNumber: 117,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                                lineNumber: 104,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                        lineNumber: 68,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                lineNumber: 55,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("hr", {
                className: "spotlight__rule spotlight__rule--bottom",
                "aria-hidden": "true"
            }, void 0, false, {
                fileName: "[project]/src/components/hero/SpotlightModule.tsx",
                lineNumber: 124,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/hero/SpotlightModule.tsx",
        lineNumber: 51,
        columnNumber: 5
    }, this);
}
_c = SpotlightModule;
var _c;
__turbopack_context__.k.register(_c, "SpotlightModule");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/rails/Rail.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Rail",
    ()=>Rail
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
const DEFAULT_COLUMNS = {
    poster: {
        base: 2.4,
        sm: 3.4,
        md: 4.4,
        lg: 5.4,
        xl: 6.4
    },
    keyart: {
        base: 1.2,
        sm: 1.8,
        md: 2.4,
        lg: 3.2,
        xl: 3.6
    },
    episode: {
        base: 1.2,
        sm: 1.8,
        md: 2.4,
        lg: 3.2,
        xl: 3.6
    },
    person: {
        base: 3.4,
        sm: 4.4,
        md: 5.4,
        lg: 6.4,
        xl: 7.4
    },
    collection: {
        base: 1.4,
        sm: 2.2,
        md: 2.8,
        lg: 3.4,
        xl: 4
    },
    free: {
        base: 1.2,
        sm: 2,
        md: 3,
        lg: 4,
        xl: 5
    }
};
function Rail(param) {
    let { title = '', eyebrow = '', description = '', moreTo, moreLabel = 'See all', density = 'poster', peekRoom = true, columns = {}, children } = param;
    _s();
    const trackRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const [atStart, setAtStart] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(true);
    const [atEnd, setAtEnd] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [showArrows, setShowArrows] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const cols = {
        ...DEFAULT_COLUMNS[density],
        ...columns
    };
    const syncScrollState = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "Rail.useCallback[syncScrollState]": ()=>{
            const el = trackRef.current;
            if (!el) return;
            const max = el.scrollWidth - el.clientWidth;
            setShowArrows(max > 8);
            setAtStart(el.scrollLeft <= 4);
            setAtEnd(el.scrollLeft >= max - 4);
        }
    }["Rail.useCallback[syncScrollState]"], []);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "Rail.useEffect": ()=>{
            syncScrollState();
            window.addEventListener('resize', syncScrollState);
            return ({
                "Rail.useEffect": ()=>window.removeEventListener('resize', syncScrollState)
            })["Rail.useEffect"];
        }
    }["Rail.useEffect"], [
        syncScrollState,
        children
    ]);
    const scrollByDir = (dir)=>{
        const el = trackRef.current;
        if (!el) return;
        el.scrollBy({
            left: dir * el.clientWidth * 0.85,
            behavior: 'smooth'
        });
    };
    const trackStyle = {
        '--rail-cols-base': String(cols.base),
        '--rail-cols-sm': String(cols.sm),
        '--rail-cols-md': String(cols.md),
        '--rail-cols-lg': String(cols.lg),
        '--rail-cols-xl': String(cols.xl)
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "rail rail--".concat(density, " ").concat(peekRoom ? 'has-peek-room' : '', " ").concat(atStart ? 'is-at-start' : '', " ").concat(atEnd ? 'is-at-end' : ''),
        children: [
            (title || eyebrow || moreTo) && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: "rail__header container-lm",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "rail__heading",
                        children: [
                            eyebrow && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "eyebrow rail__eyebrow",
                                children: eyebrow
                            }, void 0, false, {
                                fileName: "[project]/src/components/rails/Rail.tsx",
                                lineNumber: 93,
                                columnNumber: 25
                            }, this),
                            title && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                className: "rail__title",
                                children: title
                            }, void 0, false, {
                                fileName: "[project]/src/components/rails/Rail.tsx",
                                lineNumber: 94,
                                columnNumber: 23
                            }, this),
                            description && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "rail__description",
                                children: description
                            }, void 0, false, {
                                fileName: "[project]/src/components/rails/Rail.tsx",
                                lineNumber: 95,
                                columnNumber: 29
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/rails/Rail.tsx",
                        lineNumber: 92,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "rail__header-right",
                        children: [
                            moreTo && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                                href: moreTo,
                                className: "rail__more",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: moreLabel
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/rails/Rail.tsx",
                                        lineNumber: 101,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                        viewBox: "0 0 24 24",
                                        fill: "none",
                                        stroke: "currentColor",
                                        strokeWidth: "1.6",
                                        "aria-hidden": "true",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                            d: "M5 12h14M13 6l6 6-6 6"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/rails/Rail.tsx",
                                            lineNumber: 103,
                                            columnNumber: 19
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/rails/Rail.tsx",
                                        lineNumber: 102,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/rails/Rail.tsx",
                                lineNumber: 100,
                                columnNumber: 15
                            }, this),
                            showArrows && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "rail__arrows",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: "rail__arrow",
                                        disabled: atStart,
                                        "aria-label": "Scroll backward",
                                        onClick: ()=>scrollByDir(-1),
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                            viewBox: "0 0 24 24",
                                            fill: "none",
                                            stroke: "currentColor",
                                            strokeWidth: "1.6",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                                d: "M15 6l-6 6 6 6"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/rails/Rail.tsx",
                                                lineNumber: 118,
                                                columnNumber: 21
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/rails/Rail.tsx",
                                            lineNumber: 117,
                                            columnNumber: 19
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/rails/Rail.tsx",
                                        lineNumber: 110,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        className: "rail__arrow",
                                        disabled: atEnd,
                                        "aria-label": "Scroll forward",
                                        onClick: ()=>scrollByDir(1),
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                            viewBox: "0 0 24 24",
                                            fill: "none",
                                            stroke: "currentColor",
                                            strokeWidth: "1.6",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                                d: "M9 6l6 6-6 6"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/rails/Rail.tsx",
                                                lineNumber: 129,
                                                columnNumber: 21
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/rails/Rail.tsx",
                                            lineNumber: 128,
                                            columnNumber: 19
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/rails/Rail.tsx",
                                        lineNumber: 121,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/rails/Rail.tsx",
                                lineNumber: 109,
                                columnNumber: 15
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/rails/Rail.tsx",
                        lineNumber: 98,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/rails/Rail.tsx",
                lineNumber: 91,
                columnNumber: 9
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "rail__viewport",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    ref: trackRef,
                    className: "rail__track no-scrollbar",
                    style: trackStyle,
                    onScroll: syncScrollState,
                    children: children
                }, void 0, false, {
                    fileName: "[project]/src/components/rails/Rail.tsx",
                    lineNumber: 139,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/components/rails/Rail.tsx",
                lineNumber: 138,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/rails/Rail.tsx",
        lineNumber: 85,
        columnNumber: 5
    }, this);
}
_s(Rail, "TALUPuptyy1T9qzgAv5w7g5MZq4=");
_c = Rail;
var _c;
__turbopack_context__.k.register(_c, "Rail");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/progress.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getAllProgress",
    ()=>getAllProgress,
    "getProgress",
    ()=>getProgress,
    "getProgressPercent",
    ()=>getProgressPercent,
    "getResumeTimestamp",
    ()=>getResumeTimestamp,
    "listProgress",
    ()=>listProgress,
    "saveProgress",
    ()=>saveProgress,
    "startProgressTracking",
    ()=>startProgressTracking
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$storage$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/storage.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$watchlist$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/watchlist.ts [app-client] (ecmascript)");
;
;
const PROGRESS_KEY = 'watchProgress';
const TRACKED_ORIGINS = {
    'vidlink.pro': 'vidlink',
    'www.vidy.st': 'vidy',
    'cinesrc.st': 'cinesrc',
    'embed.vidrift.net': 'vidrift',
    'player.videasy.net': 'videasy',
    'vidfast.pro': 'vidfast',
    'player.vidlove.cc': 'vidlove',
    'vidcore.io': 'vidcore',
    'vsembed.ru': 'vidsrc',
    'anyembed.xyz': 'anyembed'
};
const RESUME_MESSAGES = {
    vidlove: (seconds)=>({
            type: 'seek',
            time: seconds
        }),
    vidrift: (seconds)=>({
            type: 'vidrift:resume',
            currentTime: seconds
        })
};
function parseMessage(raw) {
    if (typeof raw === 'object' && raw !== null) return raw;
    if (typeof raw === 'string') {
        try {
            return JSON.parse(raw);
        } catch (e) {
            return null;
        }
    }
    return null;
}
function normalizeProgress(origin, data) {
    const source = TRACKED_ORIGINS[origin];
    if (!source) return null;
    switch(source){
        case 'vidlink':
        case 'videasy':
        case 'vidfast':
            {
                if (data.type === 'MEDIA_DATA') {
                    const d = data.data;
                    const progress = d === null || d === void 0 ? void 0 : d.progress;
                    if (progress && progress.watched !== undefined && progress.duration !== undefined) {
                        return {
                            watched: progress.watched,
                            duration: progress.duration
                        };
                    }
                }
                if (source === 'vidlink' && data.type === 'PLAYER_EVENT') {
                    const d = data.data;
                    if (d && d.currentTime !== undefined && d.duration !== undefined) {
                        return {
                            watched: d.currentTime,
                            duration: d.duration
                        };
                    }
                }
                break;
            }
        case 'vidy':
            {
                if (data.type === 'PLAYER_EVENT') {
                    const d = data.data;
                    if (d && d.timestamp !== undefined && d.duration !== undefined) {
                        return {
                            watched: d.timestamp,
                            duration: d.duration
                        };
                    }
                }
                break;
            }
        case 'vidrift':
            {
                if (data.type === 'vidrift:progress' && data.currentTime !== undefined && data.duration !== undefined) {
                    return {
                        watched: data.currentTime,
                        duration: data.duration
                    };
                }
                break;
            }
        case 'cinesrc':
            {
                if (data.type === 'cinesrc:timeupdate' && data.currentTime !== undefined && data.duration !== undefined) {
                    return {
                        watched: data.currentTime,
                        duration: data.duration
                    };
                }
                break;
            }
        case 'vidlove':
        case 'vidcore':
        case 'anyembed':
            {
                if (data.type === 'PLAYER_EVENT') {
                    const d = data.data;
                    if (d && d.event === 'timeupdate' && d.currentTime !== undefined && d.duration !== undefined) {
                        return {
                            watched: d.currentTime,
                            duration: d.duration
                        };
                    }
                }
                break;
            }
        case 'vidsrc':
            {
                if (data.event === 'time') {
                    const time = data.data;
                    const duration = data.duration;
                    if (time !== undefined && duration !== undefined && duration > 0) {
                        return {
                            watched: time,
                            duration
                        };
                    }
                }
                break;
            }
    }
    return null;
}
function buildKey(mediaId, type, season, episode) {
    if (type === 'tv' && season && episode) {
        return "".concat(mediaId, ":tv:s").concat(season, "e").concat(episode);
    }
    return "".concat(mediaId, ":").concat(type);
}
function getAllProgress() {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$storage$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["readStorage"])(PROGRESS_KEY, {});
}
function saveProgress(mediaId, type, watched, duration, season, episode) {
    if (duration <= 0 || watched < 0) return;
    const key = buildKey(mediaId, type, season, episode);
    const completed = watched / duration * 100 >= 95;
    if (completed && (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$watchlist$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isInWatchlist"])(mediaId, type)) {
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$watchlist$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["setWatched"])(mediaId, type, true);
    }
    const map = getAllProgress();
    map[key] = {
        watched,
        duration,
        lastUpdated: Date.now(),
        type,
        season,
        episode,
        completed
    };
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$storage$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["writeStorage"])(PROGRESS_KEY, map);
}
function getProgress(mediaId, type, season, episode) {
    return getAllProgress()[buildKey(mediaId, type, season, episode)] || null;
}
function getProgressPercent(mediaId, type, season, episode) {
    const entry = getProgress(mediaId, type, season, episode);
    if (!entry || entry.duration <= 0) return 0;
    return Math.min(Math.round(entry.watched / entry.duration * 100), 100);
}
function getResumeTimestamp(mediaId, type, season, episode) {
    const entry = getProgress(mediaId, type, season, episode);
    if (!entry || entry.duration <= 0) return 0;
    const percent = entry.watched / entry.duration * 100;
    if (percent >= 95) return 0;
    return Math.floor(entry.watched);
}
function listProgress() {
    return Object.entries(getAllProgress()).map((param)=>{
        let [key, entry] = param;
        return {
            ...entry,
            mediaId: key.split(':')[0]
        };
    });
}
function startProgressTracking(mediaId, type, season, episode) {
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    const resumeAt = getResumeTimestamp(mediaId, type, season, episode);
    let resumePending = resumeAt > 0;
    const handler = (event)=>{
        var _event_origin;
        const origin = ((_event_origin = event.origin) === null || _event_origin === void 0 ? void 0 : _event_origin.replace(/^https?:\/\//, '')) || '';
        if (!TRACKED_ORIGINS[origin]) return;
        const data = parseMessage(event.data);
        if (!data) return;
        const progress = normalizeProgress(origin, data);
        if (!progress) return;
        const resumeMessage = RESUME_MESSAGES[TRACKED_ORIGINS[origin]];
        if (resumePending && resumeMessage) {
            var _this;
            resumePending = false;
            (_this = event.source) === null || _this === void 0 ? void 0 : _this.postMessage(resumeMessage(resumeAt), event.origin);
            return;
        }
        saveProgress(mediaId, type, progress.watched, progress.duration, season, episode);
        window.dispatchEvent(new Event('moovie:progress-updated'));
    };
    window.addEventListener('message', handler);
    return ()=>window.removeEventListener('message', handler);
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/rails/ContinueShelf.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ContinueShelf",
    ()=>ContinueShelf
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$Rail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/rails/Rail.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$history$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/history.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$progress$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/progress.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$image$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/image.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
;
;
;
function ContinueShelf(param) {
    let { title = 'Continue watching', eyebrow = 'Pick up where you left off' } = param;
    _s();
    const [entries, setEntries] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])([]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "ContinueShelf.useEffect": ()=>{
            const compute = {
                "ContinueShelf.useEffect.compute": ()=>{
                    const titles = new Map((0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$history$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getViewHistory"])().map({
                        "ContinueShelf.useEffect.compute": (item)=>[
                                "".concat(item.type, ":").concat(item.id),
                                item
                            ]
                    }["ContinueShelf.useEffect.compute"]));
                    const latest = new Map();
                    for (const progress of (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$progress$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["listProgress"])()){
                        const key = "".concat(progress.type, ":").concat(progress.mediaId);
                        const item = titles.get(key);
                        const started = progress.completed || progress.watched >= progress.duration * 0.01;
                        const current = latest.get(key);
                        if (item && started && (!current || progress.lastUpdated > current.progress.lastUpdated)) {
                            latest.set(key, {
                                progress,
                                item
                            });
                        }
                    }
                    const list = [
                        ...latest.values()
                    ].filter({
                        "ContinueShelf.useEffect.compute.list": (param)=>{
                            let { progress } = param;
                            return !(progress.completed && progress.type === 'movie');
                        }
                    }["ContinueShelf.useEffect.compute.list"]).sort({
                        "ContinueShelf.useEffect.compute.list": (a, b)=>b.progress.lastUpdated - a.progress.lastUpdated
                    }["ContinueShelf.useEffect.compute.list"]).slice(0, 12).map({
                        "ContinueShelf.useEffect.compute.list": (param)=>{
                            let { progress, item } = param;
                            var _item_title;
                            const pct = Math.min(Math.round(progress.watched / progress.duration * 100), 100);
                            const isTv = item.type === 'tv' && progress.season && progress.episode;
                            const resumePath = isTv ? "/stream/tv-show/".concat(item.id, "/season/").concat(progress.season, "/episode/").concat(progress.episode) : "/stream/movie/".concat(item.id);
                            const subtitle = isTv ? "S".concat(progress.season, " · E").concat(progress.episode) : "".concat(pct, "% watched");
                            return {
                                id: item.id,
                                type: item.type,
                                title: item.title,
                                image: item.image ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$image$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getWebImage"])(item.image, 'medium') : '',
                                initial: (((_item_title = item.title) === null || _item_title === void 0 ? void 0 : _item_title[0]) || '·').toUpperCase(),
                                eyebrow: item.type === 'tv' ? 'Series' : 'Film',
                                subtitle,
                                resumePath,
                                progress: pct,
                                ariaLabel: "Resume ".concat(item.title)
                            };
                        }
                    }["ContinueShelf.useEffect.compute.list"]);
                    setEntries(list);
                }
            }["ContinueShelf.useEffect.compute"];
            compute();
            window.addEventListener('moovie:progress-updated', compute);
            return ({
                "ContinueShelf.useEffect": ()=>window.removeEventListener('moovie:progress-updated', compute)
            })["ContinueShelf.useEffect"];
        }
    }["ContinueShelf.useEffect"], []);
    if (entries.length === 0) return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$Rail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Rail"], {
        title: title,
        eyebrow: eyebrow,
        density: "keyart",
        peekRoom: false,
        children: entries.map((entry)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
                className: "continue",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                    href: entry.resumePath,
                    className: "continue__link",
                    "aria-label": entry.ariaLabel,
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "continue__art",
                            children: [
                                entry.image ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                    src: entry.image,
                                    alt: entry.title,
                                    loading: "lazy",
                                    decoding: "async"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                                    lineNumber: 89,
                                    columnNumber: 17
                                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "continue__placeholder",
                                    "aria-hidden": "true",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: entry.initial
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                                        lineNumber: 92,
                                        columnNumber: 19
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                                    lineNumber: 91,
                                    columnNumber: 17
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "continue__scrim",
                                    "aria-hidden": "true"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                                    lineNumber: 95,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "continue__play",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                        viewBox: "0 0 24 24",
                                        fill: "currentColor",
                                        "aria-hidden": "true",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                            d: "M8 5v14l11-7z"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                                            lineNumber: 98,
                                            columnNumber: 19
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                                        lineNumber: 97,
                                        columnNumber: 17
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                                    lineNumber: 96,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "continue__progress",
                                    style: {
                                        width: "".concat(entry.progress, "%")
                                    },
                                    "aria-valuenow": entry.progress,
                                    "aria-valuemin": 0,
                                    "aria-valuemax": 100,
                                    role: "progressbar",
                                    "aria-label": "".concat(entry.progress, "% watched")
                                }, void 0, false, {
                                    fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                                    lineNumber: 101,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                            lineNumber: 87,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "continue__body",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "eyebrow continue__eyebrow",
                                    children: entry.eyebrow
                                }, void 0, false, {
                                    fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                                    lineNumber: 113,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h4", {
                                    className: "continue__title",
                                    children: entry.title
                                }, void 0, false, {
                                    fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                                    lineNumber: 114,
                                    columnNumber: 15
                                }, this),
                                entry.subtitle && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "meta continue__sub",
                                    children: entry.subtitle
                                }, void 0, false, {
                                    fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                                    lineNumber: 115,
                                    columnNumber: 34
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                            lineNumber: 112,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                    lineNumber: 86,
                    columnNumber: 11
                }, this)
            }, "cw-".concat(entry.type, "-").concat(entry.id), false, {
                fileName: "[project]/src/components/rails/ContinueShelf.tsx",
                lineNumber: 85,
                columnNumber: 9
            }, this))
    }, void 0, false, {
        fileName: "[project]/src/components/rails/ContinueShelf.tsx",
        lineNumber: 83,
        columnNumber: 5
    }, this);
}
_s(ContinueShelf, "si2ZVsazrWomTuBdDT2zYRo3CE0=");
_c = ContinueShelf;
var _c;
__turbopack_context__.k.register(_c, "ContinueShelf");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/rails/TopTenRail.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "TopTenRail",
    ()=>TopTenRail
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$Rail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/rails/Rail.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$image$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/image.ts [app-client] (ecmascript)");
;
;
;
;
function TopTenRail(param) {
    let { items, title = 'Top 10 Today', eyebrow = 'The Marquee', description = '', moreTo } = param;
    const displayItems = items.slice(0, 10);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$Rail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Rail"], {
        title: title,
        eyebrow: eyebrow,
        description: description,
        moreTo: moreTo,
        density: "free",
        peekRoom: false,
        columns: {
            base: 1.4,
            sm: 2.2,
            md: 3.2,
            lg: 4.2,
            xl: 5.2
        },
        children: displayItems.map((item, idx)=>{
            var _item_title;
            const poster = item.posterPath ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$image$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getWebImage"])(item.posterPath, 'medium') : '';
            const href = item.type === 'tv' ? "/tv-show/".concat(item.id) : "/movie/".concat(item.id);
            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
                className: "topten",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "topten__numeral",
                        "aria-hidden": "true",
                        children: idx + 1
                    }, void 0, false, {
                        fileName: "[project]/src/components/rails/TopTenRail.tsx",
                        lineNumber: 45,
                        columnNumber: 13
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                        href: href,
                        className: "topten__poster",
                        "aria-label": "".concat(idx + 1, ". ").concat(item.title),
                        children: poster ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                            src: poster,
                            alt: item.title,
                            loading: "lazy",
                            decoding: "async"
                        }, void 0, false, {
                            fileName: "[project]/src/components/rails/TopTenRail.tsx",
                            lineNumber: 54,
                            columnNumber: 17
                        }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "topten__placeholder",
                            "aria-hidden": "true",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                children: (((_item_title = item.title) === null || _item_title === void 0 ? void 0 : _item_title[0]) || '·').toUpperCase()
                            }, void 0, false, {
                                fileName: "[project]/src/components/rails/TopTenRail.tsx",
                                lineNumber: 57,
                                columnNumber: 19
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/components/rails/TopTenRail.tsx",
                            lineNumber: 56,
                            columnNumber: 17
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/rails/TopTenRail.tsx",
                        lineNumber: 48,
                        columnNumber: 13
                    }, this)
                ]
            }, "top-".concat(item.id), true, {
                fileName: "[project]/src/components/rails/TopTenRail.tsx",
                lineNumber: 44,
                columnNumber: 11
            }, this);
        })
    }, void 0, false, {
        fileName: "[project]/src/components/rails/TopTenRail.tsx",
        lineNumber: 31,
        columnNumber: 5
    }, this);
}
_c = TopTenRail;
var _c;
__turbopack_context__.k.register(_c, "TopTenRail");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/cards/PosterCard.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "PosterCard",
    ()=>PosterCard
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$image$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/image.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$genres$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/genres.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$WatchlistContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/context/WatchlistContext.tsx [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
;
;
function PosterCard(param) {
    let { id, type = 'movie', title, posterPath = null, rating = 0, releaseDate = '', genreIds = [], adult = false, size = 'md' } = param;
    var _title_;
    _s();
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"])();
    const { isInWatchlist, toggleWatchlistItem } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$WatchlistContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useWatchlist"])();
    const inWatchlist = isInWatchlist(id, type);
    const imageUrl = posterPath ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$image$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getWebImage"])(posterPath, 'medium') : '';
    var _title__toUpperCase;
    const initial = (_title__toUpperCase = title === null || title === void 0 ? void 0 : (_title_ = title[0]) === null || _title_ === void 0 ? void 0 : _title_.toUpperCase()) !== null && _title__toUpperCase !== void 0 ? _title__toUpperCase : '·';
    const year = releaseDate ? String(new Date(releaseDate).getFullYear()) : '';
    const genreLabel = genreIds.length ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$genres$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["genreName"])(genreIds[0], type) : null;
    const ratingLabel = rating > 0 ? rating.toFixed(1) : '';
    const routeTo = type === 'tv' ? "/tv-show/".concat(id) : "/movie/".concat(id);
    const streamTo = type === 'tv' ? "/stream/tv-show/".concat(id, "/season/1/episode/1") : "/stream/movie/".concat(id);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
        className: "poster-card poster-card--".concat(size),
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                href: routeTo,
                className: "poster-card__link",
                "aria-label": title,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "poster-card__poster",
                        children: [
                            imageUrl ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                src: imageUrl,
                                alt: title,
                                loading: "lazy",
                                decoding: "async",
                                className: "poster-card__img"
                            }, void 0, false, {
                                fileName: "[project]/src/components/cards/PosterCard.tsx",
                                lineNumber: 51,
                                columnNumber: 13
                            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "poster-card__img poster-card__img--empty",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "display display--italic",
                                    children: initial
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cards/PosterCard.tsx",
                                    lineNumber: 60,
                                    columnNumber: 15
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/cards/PosterCard.tsx",
                                lineNumber: 59,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "poster-card__badges",
                                children: [
                                    rating > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "poster-card__rating",
                                        "aria-label": "Rating",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                                viewBox: "0 0 24 24",
                                                fill: "currentColor",
                                                "aria-hidden": "true",
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                                    d: "m12 2 3 7 7 .6-5.3 4.7 1.6 7L12 17.7 5.7 21.3l1.6-7L2 9.6 9 9z"
                                                }, void 0, false, {
                                                    fileName: "[project]/src/components/cards/PosterCard.tsx",
                                                    lineNumber: 68,
                                                    columnNumber: 19
                                                }, this)
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/cards/PosterCard.tsx",
                                                lineNumber: 67,
                                                columnNumber: 17
                                            }, this),
                                            ratingLabel
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/cards/PosterCard.tsx",
                                        lineNumber: 66,
                                        columnNumber: 15
                                    }, this),
                                    adult && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "poster-card__adult",
                                        children: "18+"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/cards/PosterCard.tsx",
                                        lineNumber: 73,
                                        columnNumber: 23
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/cards/PosterCard.tsx",
                                lineNumber: 64,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "poster-card__scrim",
                                "aria-hidden": "true"
                            }, void 0, false, {
                                fileName: "[project]/src/components/cards/PosterCard.tsx",
                                lineNumber: 76,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/cards/PosterCard.tsx",
                        lineNumber: 49,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "poster-card__caption",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h4", {
                                className: "poster-card__title",
                                children: title
                            }, void 0, false, {
                                fileName: "[project]/src/components/cards/PosterCard.tsx",
                                lineNumber: 80,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "poster-card__meta meta",
                                children: [
                                    year && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: year
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/cards/PosterCard.tsx",
                                        lineNumber: 82,
                                        columnNumber: 22
                                    }, this),
                                    year && genreLabel && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "poster-card__dot",
                                        children: "·"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/cards/PosterCard.tsx",
                                        lineNumber: 83,
                                        columnNumber: 36
                                    }, this),
                                    genreLabel && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: genreLabel
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/cards/PosterCard.tsx",
                                        lineNumber: 84,
                                        columnNumber: 28
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/cards/PosterCard.tsx",
                                lineNumber: 81,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/cards/PosterCard.tsx",
                        lineNumber: 79,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/cards/PosterCard.tsx",
                lineNumber: 48,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "poster-card__peek",
                "aria-hidden": "true",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "poster-card__peek-actions",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            className: "poster-card__peek-btn poster-card__peek-btn--primary",
                            "aria-label": "Play ".concat(title),
                            onClick: (e)=>{
                                e.preventDefault();
                                e.stopPropagation();
                                router.push(streamTo);
                            },
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                viewBox: "0 0 24 24",
                                fill: "currentColor",
                                "aria-hidden": "true",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                    d: "M8 5v14l11-7z"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cards/PosterCard.tsx",
                                    lineNumber: 102,
                                    columnNumber: 15
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/cards/PosterCard.tsx",
                                lineNumber: 101,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/components/cards/PosterCard.tsx",
                            lineNumber: 91,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            className: "poster-card__peek-btn ".concat(inWatchlist ? 'is-added' : ''),
                            "aria-label": inWatchlist ? 'Remove from watchlist' : 'Add to watchlist',
                            onClick: (e)=>{
                                e.preventDefault();
                                e.stopPropagation();
                                toggleWatchlistItem({
                                    id,
                                    title,
                                    image: posterPath,
                                    rating,
                                    categories: genreIds,
                                    adult,
                                    type
                                });
                            },
                            children: !inWatchlist ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                viewBox: "0 0 24 24",
                                fill: "none",
                                stroke: "currentColor",
                                strokeWidth: "1.8",
                                "aria-hidden": "true",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                    d: "M12 5v14M5 12h14"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cards/PosterCard.tsx",
                                    lineNumber: 125,
                                    columnNumber: 17
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/cards/PosterCard.tsx",
                                lineNumber: 124,
                                columnNumber: 15
                            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                viewBox: "0 0 24 24",
                                fill: "none",
                                stroke: "currentColor",
                                strokeWidth: "2",
                                "aria-hidden": "true",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                    d: "m5 13 4 4L19 7"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cards/PosterCard.tsx",
                                    lineNumber: 129,
                                    columnNumber: 17
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/cards/PosterCard.tsx",
                                lineNumber: 128,
                                columnNumber: 15
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/components/cards/PosterCard.tsx",
                            lineNumber: 105,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/cards/PosterCard.tsx",
                    lineNumber: 90,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/components/cards/PosterCard.tsx",
                lineNumber: 89,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/cards/PosterCard.tsx",
        lineNumber: 47,
        columnNumber: 5
    }, this);
}
_s(PosterCard, "vD2c3vzVRFXEIGmE9yFWSELT3u0=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$WatchlistContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useWatchlist"]
    ];
});
_c = PosterCard;
var _c;
__turbopack_context__.k.register(_c, "PosterCard");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/rails/CuratedRail.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CuratedRail",
    ()=>CuratedRail
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$Rail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/rails/Rail.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cards$2f$PosterCard$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/cards/PosterCard.tsx [app-client] (ecmascript)");
;
;
;
function CuratedRail(param) {
    let { items, title, eyebrow = '', description = '', moreTo, defaultType = 'movie' } = param;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$Rail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Rail"], {
        title: title,
        eyebrow: eyebrow,
        description: description,
        moreTo: moreTo,
        density: "poster",
        children: items.map((item)=>{
            var _item_type, _item_genreIds, _item_adult, _item_type1;
            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cards$2f$PosterCard$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PosterCard"], {
                id: item.id,
                type: (_item_type = item.type) !== null && _item_type !== void 0 ? _item_type : defaultType,
                title: item.title,
                posterPath: item.posterPath,
                rating: item.rating,
                releaseDate: item.releaseDate,
                genreIds: (_item_genreIds = item.genreIds) !== null && _item_genreIds !== void 0 ? _item_genreIds : [],
                adult: (_item_adult = item.adult) !== null && _item_adult !== void 0 ? _item_adult : false
            }, "curated-".concat((_item_type1 = item.type) !== null && _item_type1 !== void 0 ? _item_type1 : defaultType, "-").concat(item.id), false, {
                fileName: "[project]/src/components/rails/CuratedRail.tsx",
                lineNumber: 42,
                columnNumber: 9
            }, this);
        })
    }, void 0, false, {
        fileName: "[project]/src/components/rails/CuratedRail.tsx",
        lineNumber: 34,
        columnNumber: 5
    }, this);
}
_c = CuratedRail;
var _c;
__turbopack_context__.k.register(_c, "CuratedRail");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/cards/KeyartTile.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "KeyartTile",
    ()=>KeyartTile
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$image$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/image.ts [app-client] (ecmascript)");
;
;
;
function KeyartTile(param) {
    let { id, type = 'movie', title, backdropPath = null, posterPath = null, rating = 0, releaseDate = '', eyebrow = '', showMeta = true, size = 'md' } = param;
    var _title_;
    const path = backdropPath || posterPath;
    const imageUrl = path ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$image$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getWebImage"])(path, size === 'lg' ? 'large' : 'medium') : '';
    var _title__toUpperCase;
    const initial = (_title__toUpperCase = title === null || title === void 0 ? void 0 : (_title_ = title[0]) === null || _title_ === void 0 ? void 0 : _title_.toUpperCase()) !== null && _title__toUpperCase !== void 0 ? _title__toUpperCase : '·';
    const year = releaseDate ? String(new Date(releaseDate).getFullYear()) : '';
    const routeTo = type === 'tv' ? "/tv-show/".concat(id) : "/movie/".concat(id);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
        className: "keyart-tile ".concat(size === 'lg' ? 'is-large' : ''),
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
            href: routeTo,
            className: "keyart-tile__link",
            "aria-label": title,
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "keyart-tile__frame",
                children: [
                    imageUrl ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                        src: imageUrl,
                        alt: title,
                        loading: "lazy",
                        decoding: "async",
                        className: "keyart-tile__img"
                    }, void 0, false, {
                        fileName: "[project]/src/components/cards/KeyartTile.tsx",
                        lineNumber: 41,
                        columnNumber: 13
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "keyart-tile__placeholder",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "display",
                            children: initial
                        }, void 0, false, {
                            fileName: "[project]/src/components/cards/KeyartTile.tsx",
                            lineNumber: 50,
                            columnNumber: 15
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/cards/KeyartTile.tsx",
                        lineNumber: 49,
                        columnNumber: 13
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "keyart-tile__scrim",
                        "aria-hidden": "true"
                    }, void 0, false, {
                        fileName: "[project]/src/components/cards/KeyartTile.tsx",
                        lineNumber: 53,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "keyart-tile__overlay",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "keyart-tile__meta",
                            children: [
                                eyebrow && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "eyebrow keyart-tile__eyebrow",
                                    children: eyebrow
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cards/KeyartTile.tsx",
                                    lineNumber: 56,
                                    columnNumber: 27
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                    className: "keyart-tile__title",
                                    children: title
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cards/KeyartTile.tsx",
                                    lineNumber: 57,
                                    columnNumber: 15
                                }, this),
                                showMeta && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "keyart-tile__row meta",
                                    children: [
                                        year && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            children: year
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/cards/KeyartTile.tsx",
                                            lineNumber: 60,
                                            columnNumber: 28
                                        }, this),
                                        rating > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "keyart-tile__rating",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                                    viewBox: "0 0 24 24",
                                                    fill: "currentColor",
                                                    "aria-hidden": "true",
                                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                                        d: "m12 2 3 7 7 .6-5.3 4.7 1.6 7L12 17.7 5.7 21.3l1.6-7L2 9.6 9 9z"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/cards/KeyartTile.tsx",
                                                        lineNumber: 64,
                                                        columnNumber: 25
                                                    }, this)
                                                }, void 0, false, {
                                                    fileName: "[project]/src/components/cards/KeyartTile.tsx",
                                                    lineNumber: 63,
                                                    columnNumber: 23
                                                }, this),
                                                rating.toFixed(1)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/components/cards/KeyartTile.tsx",
                                            lineNumber: 62,
                                            columnNumber: 21
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/cards/KeyartTile.tsx",
                                    lineNumber: 59,
                                    columnNumber: 17
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/cards/KeyartTile.tsx",
                            lineNumber: 55,
                            columnNumber: 13
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/cards/KeyartTile.tsx",
                        lineNumber: 54,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/cards/KeyartTile.tsx",
                lineNumber: 39,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/src/components/cards/KeyartTile.tsx",
            lineNumber: 38,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/cards/KeyartTile.tsx",
        lineNumber: 37,
        columnNumber: 5
    }, this);
}
_c = KeyartTile;
var _c;
__turbopack_context__.k.register(_c, "KeyartTile");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/rails/UpcomingRail.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "UpcomingRail",
    ()=>UpcomingRail
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$Rail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/rails/Rail.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cards$2f$KeyartTile$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/cards/KeyartTile.tsx [app-client] (ecmascript)");
;
;
;
function airLabel(item) {
    if (!item.releaseDate) return '';
    const d = new Date(item.releaseDate);
    const diffDays = Math.round((d.getTime() - Date.now()) / 86400000);
    if (diffDays <= 0) return 'Airing now';
    if (diffDays === 1) return 'Airs tomorrow';
    if (diffDays < 7) return "Airs in ".concat(diffDays, " days");
    return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
    });
}
function UpcomingRail(param) {
    let { items, title = 'Airing this week', eyebrow = 'On the schedule', description = '', moreTo, defaultType = 'tv' } = param;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$Rail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Rail"], {
        title: title,
        eyebrow: eyebrow,
        description: description,
        moreTo: moreTo,
        density: "keyart",
        children: items.map((item)=>{
            var _item_type, _item_rating, _item_releaseDate, _item_tag, _item_type1;
            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cards$2f$KeyartTile$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["KeyartTile"], {
                id: item.id,
                type: (_item_type = item.type) !== null && _item_type !== void 0 ? _item_type : defaultType,
                title: item.title,
                backdropPath: item.backdropPath,
                posterPath: item.posterPath,
                rating: (_item_rating = item.rating) !== null && _item_rating !== void 0 ? _item_rating : 0,
                releaseDate: (_item_releaseDate = item.releaseDate) !== null && _item_releaseDate !== void 0 ? _item_releaseDate : '',
                eyebrow: (_item_tag = item.tag) !== null && _item_tag !== void 0 ? _item_tag : airLabel(item)
            }, "up-".concat((_item_type1 = item.type) !== null && _item_type1 !== void 0 ? _item_type1 : defaultType, "-").concat(item.id), false, {
                fileName: "[project]/src/components/rails/UpcomingRail.tsx",
                lineNumber: 52,
                columnNumber: 9
            }, this);
        })
    }, void 0, false, {
        fileName: "[project]/src/components/rails/UpcomingRail.tsx",
        lineNumber: 44,
        columnNumber: 5
    }, this);
}
_c = UpcomingRail;
var _c;
__turbopack_context__.k.register(_c, "UpcomingRail");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/cards/PersonCard.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "PersonCard",
    ()=>PersonCard
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$image$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/image.ts [app-client] (ecmascript)");
;
;
;
function PersonCard(param) {
    let { id, name, profilePath = null, role = '', department = '' } = param;
    const imageUrl = profilePath ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$image$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getWebImage"])(profilePath, 'small') : '';
    const initials = name ? name.split(/\s+/).filter(Boolean).slice(0, 2).map((n)=>n[0].toUpperCase()).join('') : '·';
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
        className: "person-card",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
            href: "/actor/".concat(id),
            className: "person-card__link",
            "aria-label": name,
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "person-card__avatar",
                    children: [
                        imageUrl ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                            src: imageUrl,
                            alt: name,
                            loading: "lazy",
                            decoding: "async"
                        }, void 0, false, {
                            fileName: "[project]/src/components/cards/PersonCard.tsx",
                            lineNumber: 35,
                            columnNumber: 13
                        }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "person-card__initial",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                children: initials
                            }, void 0, false, {
                                fileName: "[project]/src/components/cards/PersonCard.tsx",
                                lineNumber: 38,
                                columnNumber: 15
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/components/cards/PersonCard.tsx",
                            lineNumber: 37,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "person-card__ring",
                            "aria-hidden": "true"
                        }, void 0, false, {
                            fileName: "[project]/src/components/cards/PersonCard.tsx",
                            lineNumber: 41,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/cards/PersonCard.tsx",
                    lineNumber: 33,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "person-card__body",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h4", {
                            className: "person-card__name",
                            children: name
                        }, void 0, false, {
                            fileName: "[project]/src/components/cards/PersonCard.tsx",
                            lineNumber: 45,
                            columnNumber: 11
                        }, this),
                        role ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "person-card__role",
                            children: role
                        }, void 0, false, {
                            fileName: "[project]/src/components/cards/PersonCard.tsx",
                            lineNumber: 47,
                            columnNumber: 13
                        }, this) : department ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "person-card__role",
                            children: department
                        }, void 0, false, {
                            fileName: "[project]/src/components/cards/PersonCard.tsx",
                            lineNumber: 49,
                            columnNumber: 13
                        }, this) : null
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/cards/PersonCard.tsx",
                    lineNumber: 44,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/cards/PersonCard.tsx",
            lineNumber: 32,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/cards/PersonCard.tsx",
        lineNumber: 31,
        columnNumber: 5
    }, this);
}
_c = PersonCard;
var _c;
__turbopack_context__.k.register(_c, "PersonCard");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/rails/MixedRail.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "MixedRail",
    ()=>MixedRail
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$Rail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/rails/Rail.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cards$2f$PosterCard$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/cards/PosterCard.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cards$2f$PersonCard$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/cards/PersonCard.tsx [app-client] (ecmascript)");
;
;
;
;
function MixedRail(param) {
    let { items, title, eyebrow = '', description = '', moreTo } = param;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$Rail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Rail"], {
        title: title,
        eyebrow: eyebrow,
        description: description,
        moreTo: moreTo,
        density: "poster",
        children: items.map((item)=>{
            var _item_profilePath, _item_role, _item_department, _item_rating, _item_releaseDate, _item_genreIds, _item_adult;
            return item.kind === 'person' ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cards$2f$PersonCard$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PersonCard"], {
                id: item.id,
                name: item.name,
                profilePath: (_item_profilePath = item.profilePath) !== null && _item_profilePath !== void 0 ? _item_profilePath : null,
                role: (_item_role = item.role) !== null && _item_role !== void 0 ? _item_role : '',
                department: (_item_department = item.department) !== null && _item_department !== void 0 ? _item_department : ''
            }, "mx-person-".concat(item.id), false, {
                fileName: "[project]/src/components/rails/MixedRail.tsx",
                lineNumber: 51,
                columnNumber: 11
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cards$2f$PosterCard$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PosterCard"], {
                id: item.id,
                type: item.kind,
                title: item.title,
                posterPath: item.posterPath,
                rating: (_item_rating = item.rating) !== null && _item_rating !== void 0 ? _item_rating : 0,
                releaseDate: (_item_releaseDate = item.releaseDate) !== null && _item_releaseDate !== void 0 ? _item_releaseDate : '',
                genreIds: (_item_genreIds = item.genreIds) !== null && _item_genreIds !== void 0 ? _item_genreIds : [],
                adult: (_item_adult = item.adult) !== null && _item_adult !== void 0 ? _item_adult : false
            }, "mx-".concat(item.kind, "-").concat(item.id), false, {
                fileName: "[project]/src/components/rails/MixedRail.tsx",
                lineNumber: 60,
                columnNumber: 11
            }, this);
        })
    }, void 0, false, {
        fileName: "[project]/src/components/rails/MixedRail.tsx",
        lineNumber: 42,
        columnNumber: 5
    }, this);
}
_c = MixedRail;
var _c;
__turbopack_context__.k.register(_c, "MixedRail");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/cards/CollectionTile.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CollectionTile",
    ()=>CollectionTile
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
;
;
function CollectionTile(param) {
    let { to, title, eyebrow = '', description = '', imageUrl = '', tint = 'rgba(255, 90, 31, 0.35)' } = param;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
        className: "collection-tile",
        style: {
            '--tile-tint': tint
        },
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
            href: to,
            className: "collection-tile__link",
            "aria-label": title,
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "collection-tile__frame",
                children: [
                    imageUrl ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                        src: imageUrl,
                        alt: title,
                        loading: "lazy",
                        decoding: "async",
                        className: "collection-tile__img"
                    }, void 0, false, {
                        fileName: "[project]/src/components/cards/CollectionTile.tsx",
                        lineNumber: 29,
                        columnNumber: 13
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "collection-tile__placeholder",
                        "aria-hidden": "true"
                    }, void 0, false, {
                        fileName: "[project]/src/components/cards/CollectionTile.tsx",
                        lineNumber: 37,
                        columnNumber: 13
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "collection-tile__wash",
                        "aria-hidden": "true"
                    }, void 0, false, {
                        fileName: "[project]/src/components/cards/CollectionTile.tsx",
                        lineNumber: 39,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "collection-tile__inner",
                        children: [
                            eyebrow && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "eyebrow collection-tile__eyebrow",
                                children: eyebrow
                            }, void 0, false, {
                                fileName: "[project]/src/components/cards/CollectionTile.tsx",
                                lineNumber: 41,
                                columnNumber: 25
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                className: "collection-tile__title",
                                children: title
                            }, void 0, false, {
                                fileName: "[project]/src/components/cards/CollectionTile.tsx",
                                lineNumber: 42,
                                columnNumber: 13
                            }, this),
                            description && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "collection-tile__desc",
                                children: description
                            }, void 0, false, {
                                fileName: "[project]/src/components/cards/CollectionTile.tsx",
                                lineNumber: 43,
                                columnNumber: 29
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "collection-tile__cta",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: "Explore"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/cards/CollectionTile.tsx",
                                        lineNumber: 45,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                        viewBox: "0 0 24 24",
                                        fill: "none",
                                        stroke: "currentColor",
                                        strokeWidth: "1.8",
                                        "aria-hidden": "true",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                            d: "M5 12h14M13 6l6 6-6 6"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/cards/CollectionTile.tsx",
                                            lineNumber: 47,
                                            columnNumber: 17
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/cards/CollectionTile.tsx",
                                        lineNumber: 46,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/cards/CollectionTile.tsx",
                                lineNumber: 44,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/cards/CollectionTile.tsx",
                        lineNumber: 40,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/cards/CollectionTile.tsx",
                lineNumber: 27,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/src/components/cards/CollectionTile.tsx",
            lineNumber: 26,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/cards/CollectionTile.tsx",
        lineNumber: 22,
        columnNumber: 5
    }, this);
}
_c = CollectionTile;
var _c;
__turbopack_context__.k.register(_c, "CollectionTile");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/feedback/ErrorState.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ErrorState",
    ()=>ErrorState
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/src/components/primitives/index.ts [app-client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/primitives/Button.tsx [app-client] (ecmascript)");
'use client';
;
;
function ErrorState(param) {
    let { title = 'This didn’t load.', message = 'Check your connection, then try again.', onRetry } = param;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "error-state container-lm",
        role: "alert",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "eyebrow",
                children: "Reel jam"
            }, void 0, false, {
                fileName: "[project]/src/components/feedback/ErrorState.tsx",
                lineNumber: 19,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                className: "error-state__title display",
                children: title
            }, void 0, false, {
                fileName: "[project]/src/components/feedback/ErrorState.tsx",
                lineNumber: 20,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "error-state__desc",
                children: message
            }, void 0, false, {
                fileName: "[project]/src/components/feedback/ErrorState.tsx",
                lineNumber: 21,
                columnNumber: 7
            }, this),
            onRetry && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                onClick: onRetry,
                children: "Try again"
            }, void 0, false, {
                fileName: "[project]/src/components/feedback/ErrorState.tsx",
                lineNumber: 22,
                columnNumber: 19
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/feedback/ErrorState.tsx",
        lineNumber: 18,
        columnNumber: 5
    }, this);
}
_c = ErrorState;
var _c;
__turbopack_context__.k.register(_c, "ErrorState");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/api/highlights.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "HIGHLIGHT_ENDPOINTS",
    ()=>HIGHLIGHT_ENDPOINTS,
    "fetchHighlightMovies",
    ()=>fetchHighlightMovies
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tmdb.ts [app-client] (ecmascript)");
;
const HIGHLIGHT_ENDPOINTS = {
    featured: {
        title: 'Featured',
        url: '3/trending/movie/day'
    },
    popular: {
        title: 'Popular',
        url: '3/movie/popular'
    },
    new: {
        title: 'New',
        url: '3/movie/now_playing'
    }
};
async function fetchHighlightMovies(type) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(HIGHLIGHT_ENDPOINTS[type].url);
    var _res_data_results;
    return (_res_data_results = res.data.results) !== null && _res_data_results !== void 0 ? _res_data_results : [];
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/api/movies.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "fetchDiscoverMovies",
    ()=>fetchDiscoverMovies,
    "fetchMovie",
    ()=>fetchMovie,
    "fetchMovieCredits",
    ()=>fetchMovieCredits,
    "fetchMovieImages",
    ()=>fetchMovieImages,
    "fetchMovieReviews",
    ()=>fetchMovieReviews,
    "fetchMovieVideos",
    ()=>fetchMovieVideos,
    "fetchSimilarMovies",
    ()=>fetchSimilarMovies
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tmdb.ts [app-client] (ecmascript)");
;
async function fetchDiscoverMovies() {
    let url = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : 'https://api.themoviedb.org/3/discover/movie';
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(url);
    return res.data;
}
async function fetchMovie(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/movie/".concat(id));
    return res.data;
}
async function fetchMovieCredits(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/movie/".concat(id, "/credits"));
    return res.data;
}
async function fetchMovieImages(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/movie/".concat(id, "/images?include_image_language=en"));
    return res.data;
}
async function fetchSimilarMovies(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/movie/".concat(id, "/similar?language=en-US&page=1"));
    return res.data;
}
async function fetchMovieVideos(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/movie/".concat(id, "/videos?language=en-US"));
    return res.data;
}
async function fetchMovieReviews(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/movie/".concat(id, "/reviews?language=en-US&page=1"));
    var _res_data_results;
    return (_res_data_results = res.data.results) !== null && _res_data_results !== void 0 ? _res_data_results : [];
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/api/tv.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "fetchDiscoverShows",
    ()=>fetchDiscoverShows,
    "fetchNewShows",
    ()=>fetchNewShows,
    "fetchOnTheAirShows",
    ()=>fetchOnTheAirShows,
    "fetchSimilarTvShows",
    ()=>fetchSimilarTvShows,
    "fetchTvShow",
    ()=>fetchTvShow,
    "fetchTvShowBySeason",
    ()=>fetchTvShowBySeason,
    "fetchTvShowCredits",
    ()=>fetchTvShowCredits,
    "fetchTvShowImages",
    ()=>fetchTvShowImages,
    "fetchTvShowReviews",
    ()=>fetchTvShowReviews,
    "fetchTvShowVideos",
    ()=>fetchTvShowVideos
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tmdb.ts [app-client] (ecmascript)");
;
async function fetchNewShows() {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('3/trending/tv/day');
    var _res_data_results;
    return (_res_data_results = res.data.results) !== null && _res_data_results !== void 0 ? _res_data_results : [];
}
async function fetchOnTheAirShows() {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('3/tv/on_the_air?language=en-US&page=1');
    var _res_data_results;
    return (_res_data_results = res.data.results) !== null && _res_data_results !== void 0 ? _res_data_results : [];
}
async function fetchDiscoverShows() {
    let url = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : 'https://api.themoviedb.org/3/discover/tv';
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(url);
    return res.data;
}
async function fetchTvShow(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/tv/".concat(id));
    return res.data;
}
async function fetchTvShowCredits(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/tv/".concat(id, "/credits"));
    return res.data;
}
async function fetchTvShowImages(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/tv/".concat(id, "/images?include_image_language=en"));
    return res.data;
}
async function fetchSimilarTvShows(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/tv/".concat(id, "/similar?language=en-US&page=1"));
    return res.data;
}
async function fetchTvShowBySeason(id, season) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/tv/".concat(id, "/season/").concat(season));
    return res.data;
}
async function fetchTvShowVideos(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/tv/".concat(id, "/videos?language=en-US"));
    return res.data;
}
async function fetchTvShowReviews(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/tv/".concat(id, "/reviews?language=en-US&page=1"));
    var _res_data_results;
    return (_res_data_results = res.data.results) !== null && _res_data_results !== void 0 ? _res_data_results : [];
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/api/actors.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "fetchActorDetails",
    ()=>fetchActorDetails,
    "fetchActorImages",
    ()=>fetchActorImages,
    "fetchCombinedCredits",
    ()=>fetchCombinedCredits,
    "fetchTopActors",
    ()=>fetchTopActors
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/tmdb.ts [app-client] (ecmascript)");
;
async function fetchTopActors() {
    let url = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : 'https://api.themoviedb.org/3/trending/person/day';
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(url);
    return res.data;
}
async function fetchActorDetails(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/person/".concat(id));
    return res.data;
}
async function fetchActorImages(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/person/".concat(id, "/images"));
    return res.data;
}
async function fetchCombinedCredits(id) {
    const res = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$tmdb$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get("3/person/".concat(id, "/combined_credits"));
    return res.data;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/views/HomeView.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "HomeView",
    ()=>HomeView
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$navigation$2f$SiteHeader$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/navigation/SiteHeader.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$navigation$2f$SiteFooter$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/navigation/SiteFooter.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$hero$2f$BillboardHero$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/hero/BillboardHero.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$hero$2f$SpotlightModule$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/hero/SpotlightModule.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$ContinueShelf$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/rails/ContinueShelf.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$TopTenRail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/rails/TopTenRail.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$CuratedRail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/rails/CuratedRail.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$UpcomingRail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/rails/UpcomingRail.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$MixedRail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/rails/MixedRail.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$Rail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/rails/Rail.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cards$2f$CollectionTile$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/cards/CollectionTile.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/src/components/primitives/index.ts [app-client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Skeleton$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/primitives/Skeleton.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$feedback$2f$ErrorState$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/feedback/ErrorState.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2f$highlights$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/api/highlights.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2f$movies$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/api/movies.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2f$tv$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/api/tv.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2f$actors$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/api/actors.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$genres$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/genres.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
const IMAGE_BASE = ("TURBOPACK compile-time value", "https://image.tmdb.org/t/p/") || 'https://image.tmdb.org/t/p/';
function HomeView() {
    var _popular_, _shows_, _actors_, _nowPlaying_;
    _s();
    const [loading, setLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(true);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [featured, setFeatured] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])([]);
    const [popular, setPopular] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])([]);
    const [nowPlaying, setNowPlaying] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])([]);
    const [shows, setShows] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])([]);
    const [onTheAir, setOnTheAir] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])([]);
    const [actors, setActors] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])([]);
    const [topRated, setTopRated] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])([]);
    const loadAll = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "HomeView.useCallback[loadAll]": async ()=>{
            setLoading(true);
            setError(false);
            try {
                const [feat, pop, np, tv, ota, act, tr] = await Promise.all([
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2f$highlights$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fetchHighlightMovies"])('featured'),
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2f$highlights$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fetchHighlightMovies"])('popular'),
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2f$highlights$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fetchHighlightMovies"])('new'),
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2f$tv$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fetchNewShows"])(),
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2f$tv$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fetchOnTheAirShows"])().catch({
                        "HomeView.useCallback[loadAll]": ()=>[]
                    }["HomeView.useCallback[loadAll]"]),
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2f$actors$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fetchTopActors"])().then({
                        "HomeView.useCallback[loadAll]": (r)=>{
                            var _r_results;
                            return (_r_results = r.results) !== null && _r_results !== void 0 ? _r_results : [];
                        }
                    }["HomeView.useCallback[loadAll]"]).catch({
                        "HomeView.useCallback[loadAll]": ()=>[]
                    }["HomeView.useCallback[loadAll]"]),
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$api$2f$movies$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fetchDiscoverMovies"])('https://api.themoviedb.org/3/discover/movie?sort_by=vote_average.desc&vote_count.gte=1500&page=1').then({
                        "HomeView.useCallback[loadAll]": (r)=>{
                            var _r_results;
                            return (_r_results = r.results) !== null && _r_results !== void 0 ? _r_results : [];
                        }
                    }["HomeView.useCallback[loadAll]"]).catch({
                        "HomeView.useCallback[loadAll]": ()=>[]
                    }["HomeView.useCallback[loadAll]"]),
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$genres$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["primeGenres"])()
                ]);
                setFeatured(feat);
                setPopular(pop);
                setNowPlaying(np);
                setShows(tv);
                setOnTheAir(ota);
                setActors(act);
                setTopRated(tr);
            } catch (e) {
                setError(true);
            } finally{
                setLoading(false);
            }
        }
    }["HomeView.useCallback[loadAll]"], []);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "HomeView.useEffect": ()=>{
            loadAll();
        }
    }["HomeView.useEffect"], [
        loadAll
    ]);
    const hero = featured[0];
    const spotlight = topRated[0] || popular[2] || featured[2];
    const mixedItems = [
        ...actors.slice(0, 6).map((a)=>({
                kind: 'person',
                id: a.id,
                name: a.name,
                profilePath: a.profile_path,
                department: a.known_for_department
            })),
        ...nowPlaying.slice(0, 8).map((m)=>({
                kind: 'movie',
                id: m.id,
                title: m.title,
                posterPath: m.poster_path,
                rating: m.vote_average,
                releaseDate: m.release_date,
                genreIds: m.genre_ids,
                adult: m.adult
            }))
    ];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$navigation$2f$SiteHeader$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SiteHeader"], {}, void 0, false, {
                fileName: "[project]/src/views/HomeView.tsx",
                lineNumber: 98,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                id: "main",
                children: loading ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "container-lm home-skeleton",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Skeleton$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Skeleton"], {
                            height: 480,
                            block: true
                        }, void 0, false, {
                            fileName: "[project]/src/views/HomeView.tsx",
                            lineNumber: 102,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$primitives$2f$Skeleton$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Skeleton"], {
                            height: 240,
                            block: true
                        }, void 0, false, {
                            fileName: "[project]/src/views/HomeView.tsx",
                            lineNumber: 103,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/views/HomeView.tsx",
                    lineNumber: 101,
                    columnNumber: 11
                }, this) : error ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$feedback$2f$ErrorState$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ErrorState"], {
                    onRetry: loadAll
                }, void 0, false, {
                    fileName: "[project]/src/views/HomeView.tsx",
                    lineNumber: 106,
                    columnNumber: 11
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        hero && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$hero$2f$BillboardHero$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["BillboardHero"], {
                            id: hero.id,
                            type: "movie",
                            title: hero.title,
                            overview: hero.overview,
                            backdropPath: hero.backdrop_path,
                            posterPath: hero.poster_path,
                            rating: hero.vote_average,
                            releaseDate: hero.release_date,
                            genreIds: hero.genre_ids,
                            adult: hero.adult,
                            eyebrow: "Now Screening"
                        }, void 0, false, {
                            fileName: "[project]/src/views/HomeView.tsx",
                            lineNumber: 110,
                            columnNumber: 15
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "home-shelves",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$ContinueShelf$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ContinueShelf"], {}, void 0, false, {
                                    fileName: "[project]/src/views/HomeView.tsx",
                                    lineNumber: 126,
                                    columnNumber: 15
                                }, this),
                                featured.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$TopTenRail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["TopTenRail"], {
                                    items: featured.map((m)=>({
                                            id: m.id,
                                            title: m.title,
                                            posterPath: m.poster_path,
                                            type: 'movie'
                                        })),
                                    moreTo: "/movies"
                                }, void 0, false, {
                                    fileName: "[project]/src/views/HomeView.tsx",
                                    lineNumber: 129,
                                    columnNumber: 17
                                }, this),
                                popular.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$CuratedRail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CuratedRail"], {
                                    title: "Popular Films",
                                    eyebrow: "Box Office",
                                    items: popular.map((m)=>({
                                            id: m.id,
                                            title: m.title,
                                            posterPath: m.poster_path,
                                            rating: m.vote_average,
                                            releaseDate: m.release_date,
                                            genreIds: m.genre_ids,
                                            adult: m.adult,
                                            type: 'movie'
                                        })),
                                    moreTo: "/movies"
                                }, void 0, false, {
                                    fileName: "[project]/src/views/HomeView.tsx",
                                    lineNumber: 141,
                                    columnNumber: 17
                                }, this),
                                spotlight && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$hero$2f$SpotlightModule$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SpotlightModule"], {
                                    id: spotlight.id,
                                    type: "movie",
                                    title: spotlight.title,
                                    eyebrow: "The Feature",
                                    overview: spotlight.overview,
                                    backdropPath: spotlight.backdrop_path,
                                    posterPath: spotlight.poster_path,
                                    rating: spotlight.vote_average,
                                    releaseDate: spotlight.release_date
                                }, void 0, false, {
                                    fileName: "[project]/src/views/HomeView.tsx",
                                    lineNumber: 159,
                                    columnNumber: 17
                                }, this),
                                shows.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$CuratedRail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CuratedRail"], {
                                    title: "Trending Series",
                                    eyebrow: "Small Screen",
                                    defaultType: "tv",
                                    items: shows.map((s)=>({
                                            id: s.id,
                                            title: s.name,
                                            posterPath: s.poster_path,
                                            rating: s.vote_average,
                                            releaseDate: s.first_air_date || s.release_date,
                                            genreIds: s.genre_ids,
                                            adult: s.adult,
                                            type: 'tv'
                                        })),
                                    moreTo: "/tv-shows"
                                }, void 0, false, {
                                    fileName: "[project]/src/views/HomeView.tsx",
                                    lineNumber: 173,
                                    columnNumber: 17
                                }, this),
                                onTheAir.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$UpcomingRail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["UpcomingRail"], {
                                    items: onTheAir.slice(0, 10).map((s)=>({
                                            id: s.id,
                                            title: s.name,
                                            backdropPath: s.backdrop_path,
                                            posterPath: s.poster_path,
                                            rating: s.vote_average,
                                            releaseDate: s.first_air_date,
                                            type: 'tv'
                                        })),
                                    moreTo: "/tv-shows"
                                }, void 0, false, {
                                    fileName: "[project]/src/views/HomeView.tsx",
                                    lineNumber: 192,
                                    columnNumber: 17
                                }, this),
                                mixedItems.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$MixedRail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["MixedRail"], {
                                    title: "Faces & New Releases",
                                    eyebrow: "In Focus",
                                    items: mixedItems,
                                    moreTo: "/actors"
                                }, void 0, false, {
                                    fileName: "[project]/src/views/HomeView.tsx",
                                    lineNumber: 207,
                                    columnNumber: 17
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$rails$2f$Rail$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Rail"], {
                                    title: "Curated Hubs",
                                    eyebrow: "Departments",
                                    density: "collection",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cards$2f$CollectionTile$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CollectionTile"], {
                                            to: "/movies",
                                            eyebrow: "Cinema",
                                            title: "Feature Films",
                                            description: "Explore the full film catalogue by genre, era, and score.",
                                            imageUrl: ((_popular_ = popular[1]) === null || _popular_ === void 0 ? void 0 : _popular_.backdrop_path) ? "".concat(IMAGE_BASE, "w780").concat(popular[1].backdrop_path) : ''
                                        }, void 0, false, {
                                            fileName: "[project]/src/views/HomeView.tsx",
                                            lineNumber: 216,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cards$2f$CollectionTile$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CollectionTile"], {
                                            to: "/tv-shows",
                                            eyebrow: "Television",
                                            title: "Series & Miniseries",
                                            description: "Ongoing dramas, limited runs, and returning favourites.",
                                            imageUrl: ((_shows_ = shows[0]) === null || _shows_ === void 0 ? void 0 : _shows_.backdrop_path) ? "".concat(IMAGE_BASE, "w780").concat(shows[0].backdrop_path) : '',
                                            tint: "rgba(201, 167, 106, 0.3)"
                                        }, void 0, false, {
                                            fileName: "[project]/src/views/HomeView.tsx",
                                            lineNumber: 223,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cards$2f$CollectionTile$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CollectionTile"], {
                                            to: "/actors",
                                            eyebrow: "Talent",
                                            title: "Actors & Filmmakers",
                                            description: "Profiles, filmographies, and credits across screen history.",
                                            imageUrl: ((_actors_ = actors[0]) === null || _actors_ === void 0 ? void 0 : _actors_.profile_path) ? "".concat(IMAGE_BASE, "w780").concat(actors[0].profile_path) : '',
                                            tint: "rgba(107, 163, 104, 0.28)"
                                        }, void 0, false, {
                                            fileName: "[project]/src/views/HomeView.tsx",
                                            lineNumber: 231,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cards$2f$CollectionTile$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CollectionTile"], {
                                            to: "/watchlist",
                                            eyebrow: "Personal",
                                            title: "Your Watchlist",
                                            description: "Saved titles and films you have queued for tonight.",
                                            imageUrl: ((_nowPlaying_ = nowPlaying[0]) === null || _nowPlaying_ === void 0 ? void 0 : _nowPlaying_.backdrop_path) ? "".concat(IMAGE_BASE, "w780").concat(nowPlaying[0].backdrop_path) : '',
                                            tint: "rgba(255, 90, 31, 0.35)"
                                        }, void 0, false, {
                                            fileName: "[project]/src/views/HomeView.tsx",
                                            lineNumber: 239,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/views/HomeView.tsx",
                                    lineNumber: 215,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/views/HomeView.tsx",
                            lineNumber: 125,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true)
            }, void 0, false, {
                fileName: "[project]/src/views/HomeView.tsx",
                lineNumber: 99,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$navigation$2f$SiteFooter$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SiteFooter"], {}, void 0, false, {
                fileName: "[project]/src/views/HomeView.tsx",
                lineNumber: 252,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true);
}
_s(HomeView, "GZ2cojWewJqvdhEdCP6TPeP3lWs=");
_c = HomeView;
var _c;
__turbopack_context__.k.register(_c, "HomeView");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
]);

//# sourceMappingURL=src_0c1ad8de._.js.map