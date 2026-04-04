from types import SimpleNamespace

from django.test import SimpleTestCase

from .views.driver_views import validate_team_dispatch_target_driver


class TeamDispatchTargetDriverValidationTests(SimpleTestCase):
    def test_return_trip_allows_cross_team_driver(self):
        leader = SimpleNamespace(team_id=11)
        target_driver = SimpleNamespace(team_id=22)

        error = validate_team_dispatch_target_driver(
            leader,
            target_driver,
            "return_trip",
        )

        self.assertIsNone(error)

    def test_new_match_rejects_cross_team_driver(self):
        leader = SimpleNamespace(team_id=11)
        target_driver = SimpleNamespace(team_id=22)

        error = validate_team_dispatch_target_driver(
            leader,
            target_driver,
            "new_match",
        )

        self.assertEqual(error, "只能指派給同小組司機")

    def test_team_assist_rejects_cross_team_driver(self):
        leader = SimpleNamespace(team_id=11)
        target_driver = SimpleNamespace(team_id=22)

        error = validate_team_dispatch_target_driver(
            leader,
            target_driver,
            "team_assist",
        )

        self.assertEqual(error, "只能指派給同小組司機")

    def test_same_team_driver_is_still_allowed(self):
        leader = SimpleNamespace(team_id=11)
        target_driver = SimpleNamespace(team_id=11)

        error = validate_team_dispatch_target_driver(
            leader,
            target_driver,
            "new_match",
        )

        self.assertIsNone(error)
