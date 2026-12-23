// A `var define` in a class member or a getter is that member's own. The call beside the
// class is NetSuite's, and noInvalidDefine reports it (#345).
(function () {
	class Loader {
		static {
			if (Loader) {
				var define = 1;
			}
		}
		constructor(x) {
			var define = x;
		}
		load(x) {
			var define = x;
		}
		get x() {
			var define = 1;
			return define;
		}
		set x(x) {
			var define = x;
		}
	}
	const other = {
		get x() {
			var define = 1;
			return define;
		},
	};
	define(1);
	return [Loader, other];
})();
